#!/usr/bin/env node
// REVIEW link check (spec 2026-12-10-pre-launch-review, Step 5).
//   node link-check.mjs prod             crawl both production sitemaps (docs without /api/) + extra routes
//   node link-check.mjs src <files...>   check the absolute URLs written in source files (before a deploy)
// Exit 1 when any link is broken. Hosts that block bots are reported as `manual` and don't fail the run.

import { readFileSync } from "node:fs"

const CONCURRENCY = 16
const TIMEOUT_MS = 15_000
const USER_AGENT = "Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15"
const BOT_BLOCKING_HOSTS = new Set(["www.npmjs.com", "npmjs.com", "www.linkedin.com", "linkedin.com", "x.com", "twitter.com", "buymeacoffee.com", "www.buymeacoffee.com", "github.com"])
const IGNORED_HOSTS = new Set(["localhost", "127.0.0.1", "0.0.0.0", "example.com", "your-app.vercel.app"])
const SITEMAPS = ["https://vexcms.dev/sitemap.xml", "https://docs.vexcms.dev/sitemap-index.xml"]
const EXTRA_PAGES = [
  "https://vexcms.dev/tour",
  "https://vexcms.dev/admin",
  "https://vexcms.dev/auth/sign-in",
  "https://vexcms.dev/auth/sign-up",
  "https://vexcms.dev/auth/forgot-password",
  "https://vexcms.dev/unauthorized",
]

async function fetchText(url) {
  const response = await fetch(url, { headers: { "user-agent": USER_AGENT }, signal: AbortSignal.timeout(TIMEOUT_MS) })
  return response.text()
}

async function sitemapPages(url) {
  const xml = await fetchText(url)
  const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1].trim())
  if (xml.includes("<sitemapindex")) return (await Promise.all(locs.map(sitemapPages))).flat()
  return locs.filter((loc) => !new URL(loc).pathname.startsWith("/api/"))
}

function isCheckable(raw) {
  if (/[<>{}$`]/.test(raw) || raw.includes("...")) return false
  let url
  try {
    url = new URL(raw)
  } catch {
    return false
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") return false
  if (IGNORED_HOSTS.has(url.hostname) || url.hostname.endsWith(".convex.cloud") || url.hostname.endsWith(".convex.site")) return false
  return true
}

function hrefsOf(html, pageUrl) {
  const found = new Set()
  for (const match of html.matchAll(/\shref="([^"#][^"]*)"/g)) {
    const raw = match[1].replaceAll("&amp;", "&")
    if (/^(mailto|tel|javascript|data):/.test(raw)) continue
    try {
      const url = new URL(raw, pageUrl)
      url.hash = ""
      found.add(url.href)
    } catch {}
  }
  return found
}

function urlsInSource(text) {
  const found = new Set()
  for (const match of text.matchAll(/https?:\/\/[^\s"'`<>()\]\\|]+/g)) {
    found.add(match[0].replace(/[.,;:!?*_]+$/, ""))
  }
  return found
}

async function status(url) {
  try {
    const response = await fetch(url, { headers: { "user-agent": USER_AGENT }, redirect: "follow", signal: AbortSignal.timeout(TIMEOUT_MS) })
    await response.body?.cancel()
    return { code: response.status, final: response.url }
  } catch (error) {
    return { code: 0, final: String(error.cause?.code ?? error.name) }
  }
}

async function mapLimit(items, limit, fn) {
  const results = new Array(items.length)
  let next = 0
  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, async () => {
      while (next < items.length) {
        const index = next++
        results[index] = await fn(items[index])
      }
    }),
  )
  return results
}

const [mode, ...files] = process.argv.slice(2)
const sourcesByUrl = new Map()
const addSource = (url, source) => {
  if (!isCheckable(url)) return
  if (!sourcesByUrl.has(url)) sourcesByUrl.set(url, new Set())
  sourcesByUrl.get(url).add(source)
}

if (mode === "prod") {
  const pages = [...new Set([...(await Promise.all(SITEMAPS.map(sitemapPages))).flat(), ...EXTRA_PAGES])]
  await mapLimit(pages, CONCURRENCY, async (page) => {
    addSource(page, "sitemap")
    const html = await fetchText(page).catch(() => "")
    for (const href of hrefsOf(html, page)) {
      if (new URL(href).pathname.startsWith("/api/") && new URL(href).hostname === "docs.vexcms.dev") continue
      addSource(href, page)
    }
  })
  console.log(`pages crawled: ${pages.length}`)
} else if (mode === "src" && files.length > 0) {
  for (const file of files) for (const url of urlsInSource(readFileSync(file, "utf8"))) addSource(url, file)
} else {
  console.error("usage: link-check.mjs prod | src <files...>")
  process.exit(2)
}

const urls = [...sourcesByUrl.keys()].sort()
const results = await mapLimit(urls, CONCURRENCY, status)
let broken = 0
let manual = 0
urls.forEach((url, index) => {
  const { code, final } = results[index]
  if (code >= 200 && code < 400) return
  const from = [...sourcesByUrl.get(url)].slice(0, 3).join(", ")
  if ((code === 403 || code === 429 || code === 999) && BOT_BLOCKING_HOSTS.has(new URL(url).hostname)) {
    manual++
    console.log(`MANUAL ${code} ${url}  (from ${from})`)
    return
  }
  broken++
  console.log(`BROKEN ${code || final} ${url}${final && final !== url && code ? ` -> ${final}` : ""}  (from ${from})`)
})
console.log(`links checked: ${urls.length}, broken: ${broken}, manual: ${manual}`)
process.exit(broken > 0 ? 1 : 0)
