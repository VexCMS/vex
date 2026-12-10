import type { Infer } from "convex/values"

import { FOUNDING_MEMBER_STATUSES, TABLE_SLUG_FOUNDING_MEMBERS } from "@vexcms/paddle/collections"
import { v } from "convex/values"
import * as z from "zod"

import { TABLE_SLUG_TELEMETRY_DEPLOYMENT_DAYS, TABLE_SLUG_TELEMETRY_PROJECTS } from "~/db/constants"
import { find } from "~/vexcms/api"

import type { DiscordEmbed } from "./discord"

import { internal } from "../_generated/api"
import { internalAction, internalQuery } from "../_generated/server"
import { readFoundingEnv } from "../founding/env"
import { countSeatsTaken } from "../founding/seats"
import { DISCORD_CHANNELS, DISCORD_COLORS, sendDiscordMessage } from "./discord"
import { fetchWithTimeout } from "./fetchWithTimeout"

const DAY_MS = 86_400_000

/** How many UTC days each digest covers. */
const DIGEST_PERIOD_DAYS = { day: 1, week: 7 } as const

/**
 * Telemetry rows per digest page. Project and deployment-day rows carry the
 * anonymized config (up to 512 KB each), so the digest pages through them
 * instead of reading a whole window in one query.
 */
const DIGEST_PAGE_SIZE = 25

/** Discord rejects a whole embed whose field value is longer than this. */
const DISCORD_FIELD_VALUE_MAX = 1024

/** Longest visitor-supplied value (a page path, a referrer) shown in the digest. */
const INLINE_VALUE_MAX = 60

const GITHUB_REPO = "VexCMS/vex"
const NPM_PACKAGES = ["@vexcms/core", "create-vexcms"] as const

const githubRepoSchema = z.object({ forks_count: z.number(), open_issues_count: z.number(), stargazers_count: z.number() })
const npmDownloadsSchema = z.object({ downloads: z.number() })

/**
 * The Vercel projects whose Web Analytics the digest reads. Each needs a
 * project-scoped token (`VERCEL_ANALYTICS_TOKEN_<KEY>`) and its project name
 * or ID (`VERCEL_ANALYTICS_PROJECT_<KEY>`) in Convex env; a site missing
 * either is left out.
 */
const VERCEL_SITES = [
  { key: "WWW", label: "vexcms.dev" },
  { key: "DOCS", label: "docs" },
] as const

const vercelCountSchema = z.object({ data: z.object({ pageviews: z.number(), visitors: z.number() }) })
const vercelTopSchema = z.object({ data: z.array(z.record(z.string(), z.unknown())) })

/** A configured {@link VERCEL_SITES} entry with its credentials. */
interface VercelSite {
  label: string
  project: string
  token: string
}

/** `**3** new projects` / `**1,234** views`: the bolded count with its noun in the right number. */
function count(value: number, singular: string, plural = `${singular}s`): string {
  return `**${value.toLocaleString("en-US")}** ${value === 1 ? singular : plural}`
}

/**
 * GETs JSON from a stats API.
 *
 * @throws `HTTP <status>` on a non-2xx answer, the timeout, or the network error.
 */
async function getJson(props: { headers?: Record<string, string>; url: string | URL }): Promise<unknown> {
  const response = await fetchWithTimeout({ init: { headers: props.headers }, url: props.url })
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`)
  }
  return response.json()
}

/**
 * Shows a value as inline code. Visitor-supplied text (paths, referrers) can
 * be any length and contain backticks, so backticks are dropped and the value
 * is cut to {@link INLINE_VALUE_MAX} characters.
 */
function inlineCode(value: string): string {
  const clean = value.replaceAll("`", "")
  return `\`${clean.length > INLINE_VALUE_MAX ? `${clean.slice(0, INLINE_VALUE_MAX - 1)}…` : clean}\``
}

/** One GET against Vercel's Web Analytics API (production traffic). */
async function queryVercelAnalytics(props: { params: Record<string, string>; path: string; site: VercelSite }): Promise<unknown> {
  const url = new URL(`https://api.vercel.com/v1/query/web-analytics/${props.path}`)
  url.searchParams.set("projectId", props.site.project)
  for (const [name, value] of Object.entries(props.params)) {
    url.searchParams.set(name, value)
  }
  return getJson({ headers: { authorization: `Bearer ${props.site.token}` }, url })
}

/**
 * The weekly GitHub field: stars, forks and open issues + PRs from the REST
 * API. Convex's outbound IP is shared, so anonymous calls hit GitHub's
 * 60/hour limit; `GITHUB_DIGEST_TOKEN` (a fine-grained token with no
 * permissions, public repos only) authenticates the call when set.
 */
async function readGithubField(): Promise<string> {
  return readOrUnavailable({
    label: "GitHub stats",
    read: async () => {
      const token = process.env.GITHUB_DIGEST_TOKEN
      const repo = githubRepoSchema.parse(
        await getJson({
          headers: { accept: "application/vnd.github+json", "user-agent": "vexcms-digest", ...(token ? { authorization: `Bearer ${token}` } : {}) },
          url: `https://api.github.com/repos/${GITHUB_REPO}`,
        }),
      )
      return [`⭐ ${count(repo.stargazers_count, "star")}`, `🍴 ${count(repo.forks_count, "fork")}`, `📬 **${repo.open_issues_count.toLocaleString("en-US")}** open issues + PRs`].join("\n")
    },
  })
}

/** The weekly npm field: last-7-day downloads per package from npm's public downloads API. */
async function readNpmField(): Promise<string> {
  const lines = await Promise.all(
    NPM_PACKAGES.map(
      async (name) =>
        `${inlineCode(name)} ${await readOrUnavailable({
          label: `npm downloads for ${name}`,
          read: async () => {
            const { downloads } = npmDownloadsSchema.parse(await getJson({ url: `https://api.npmjs.org/downloads/point/last-week/${name}` }))
            return `**${downloads.toLocaleString("en-US")}**`
          },
        })}`,
    ),
  )
  return lines.join("\n")
}

/**
 * Runs one digest read. A failure (HTTP error, timeout, unexpected body)
 * logs `digest: <label> unavailable: <reason>` and shows `_unavailable_`, so
 * one broken source never stops the digest.
 */
async function readOrUnavailable(props: { label: string; read: () => Promise<string> }): Promise<string> {
  try {
    return await props.read()
  } catch (error) {
    console.error(`digest: ${props.label} unavailable: ${error instanceof Error ? error.message : String(error)}`)
    return "_unavailable_"
  }
}

/** Top 3 `requestPath` or `referrerHostname` values per configured site for [`fromMs`, `toMs`), skipping Vercel's "Others" bucket and direct visits. */
async function readTopField(props: { dimension: "referrerHostname" | "requestPath"; fromMs: number; sites: VercelSite[]; toMs: number }): Promise<string> {
  const lines = await Promise.all(
    props.sites.map(
      async (site) =>
        `**${site.label}** ${await readOrUnavailable({
          label: `Vercel ${props.dimension} for ${site.label}`,
          read: async () => {
            const { data } = vercelTopSchema.parse(
              await queryVercelAnalytics({
                params: { by: props.dimension, limit: "3", since: String(props.fromMs), until: String(props.toMs - 1) },
                path: "visits/aggregate",
                site,
              }),
            )
            const top = data.flatMap((row) => {
              const value = row[props.dimension]
              return typeof value === "string" && value !== "" && value !== "Others" && typeof row.pageviews === "number"
                ? [`${inlineCode(value)} ${row.pageviews.toLocaleString("en-US")}`]
                : []
            })
            return top.length > 0 ? top.join(" · ") : "_none_"
          },
        })}`,
    ),
  )
  return lines.join("\n")
}

/** `**vexcms.dev** 1,234 views · 567 visitors` per configured site for [`fromMs`, `toMs`). */
async function readTrafficField(props: { fromMs: number; sites: VercelSite[]; toMs: number }): Promise<string> {
  const lines = await Promise.all(
    props.sites.map(
      async (site) =>
        `**${site.label}** ${await readOrUnavailable({
          label: `Vercel traffic for ${site.label}`,
          read: async () => {
            const { data } = vercelCountSchema.parse(
              await queryVercelAnalytics({ params: { since: String(props.fromMs), until: String(props.toMs - 1) }, path: "visits/count", site }),
            )
            return `${count(data.pageviews, "view")} · ${count(data.visitors, "visitor")}`
          },
        })}`,
    ),
  )
  return lines.join("\n")
}

/** The {@link VERCEL_SITES} that have both env vars set. */
function readVercelSites(): VercelSite[] {
  return VERCEL_SITES.flatMap(({ key, label }) => {
    const token = process.env[`VERCEL_ANALYTICS_TOKEN_${key}`]
    const project = process.env[`VERCEL_ANALYTICS_PROJECT_${key}`]
    return token && project ? [{ label, project, token }] : []
  })
}

const paginationArgs = { cursor: v.union(v.string(), v.null()) }

const newProjectsPageValidator = v.object({ continueCursor: v.string(), count: v.number(), isDone: v.boolean() })

/** One page of {@link newProjectsPage}. */
type NewProjectsPage = Infer<typeof newProjectsPageValidator>

const deploymentDaysPageValidator = v.object({
  continueCursor: v.string(),
  isDone: v.boolean(),
  rows: v.array(v.object({ adminInitCount: v.number(), deploymentId: v.string(), nodeEnv: v.string() })),
})

/** One page of {@link deploymentDaysPage}. */
type DeploymentDaysPage = Infer<typeof deploymentDaysPageValidator>

/**
 * One page of the projects active since `fromMs`, counting those first seen
 * inside [`fromMs`, `toMs`). Every project first seen in the window was also
 * last seen after `fromMs`, so the `by_lastSeenAt` range holds them all.
 */
export const newProjectsPage = internalQuery({
  args: { ...paginationArgs, fromMs: v.number(), toMs: v.number() },
  returns: newProjectsPageValidator,
  handler: async (ctx, args) => {
    const result = await find({
      access: { bypass: true },
      collection: TABLE_SLUG_TELEMETRY_PROJECTS,
      ctx,
      paginationOpts: { cursor: args.cursor, numItems: DIGEST_PAGE_SIZE },
      withIndex: { name: "by_lastSeenAt", range: (q) => q.gte("lastSeenAt", args.fromMs) },
    })
    return {
      continueCursor: result.continueCursor,
      count: result.page.filter((project) => project.firstSeenAt >= args.fromMs && project.firstSeenAt < args.toMs).length,
      isDone: result.isDone,
    }
  },
})

/** One page of the runtime deployment-day rows for the UTC days `fromDay`…`toDay`, reduced to what the digest counts. */
export const deploymentDaysPage = internalQuery({
  args: { ...paginationArgs, fromDay: v.string(), toDay: v.string() },
  returns: deploymentDaysPageValidator,
  handler: async (ctx, args) => {
    const result = await find({
      access: { bypass: true },
      collection: TABLE_SLUG_TELEMETRY_DEPLOYMENT_DAYS,
      ctx,
      paginationOpts: { cursor: args.cursor, numItems: DIGEST_PAGE_SIZE },
      withIndex: { name: "by_day", range: (q) => q.gte("day", args.fromDay).lte("day", args.toDay) },
    })
    return {
      continueCursor: result.continueCursor,
      isDone: result.isDone,
      rows: result.page.map((row) => ({ adminInitCount: row.adminInitCount ?? 0, deploymentId: row.deploymentId, nodeEnv: row.nodeEnv })),
    }
  },
})

/**
 * Founding activity inside [`fromMs`, `toMs`): sales by purchase time;
 * refunds and disputes by members whose latest event in the window left them
 * `refunded` or `disputed`; and the seats held now.
 */
export const foundingStats = internalQuery({
  args: { fromMs: v.number(), toMs: v.number() },
  returns: v.object({ disputes: v.number(), refunds: v.number(), sales: v.number(), seatsTaken: v.number() }),
  handler: async (ctx, args) => {
    const members = await find({ access: { bypass: true }, collection: TABLE_SLUG_FOUNDING_MEMBERS, ctx })
    const inWindow = (time: number | undefined) => time !== undefined && time >= args.fromMs && time < args.toMs
    const latestIs = (status: string) => members.filter((member) => member.status === status && inWindow(member.lastEventAt)).length
    return {
      disputes: latestIs(FOUNDING_MEMBER_STATUSES.disputed),
      refunds: latestIs(FOUNDING_MEMBER_STATUSES.refunded),
      sales: members.filter((member) => inWindow(member.purchasedAt)).length,
      seatsTaken: await countSeatsTaken({ ctx }),
    }
  },
})

/** Embed bar colour per digest: Discord blurple for daily, green for weekly. */
const DIGEST_COLORS = { day: DISCORD_COLORS.blurple, week: DISCORD_COLORS.green } as const

/**
 * An empty third column. Discord fits three inline fields per row, so filling
 * the third slot makes the next pair start a new row without the tall gap a
 * full-width spacer field leaves.
 */
const EMPTY_COLUMN = { inline: true, name: "\u200b", value: "\u200b" }

/** A blank line appended to every field but the last, so all sections sit the same distance apart. */
const SECTION_GAP = "\n\u200b"

/** `Dec 9` for a UTC day. */
function shortDay(ms: number): string {
  return new Date(ms).toLocaleDateString("en-US", { day: "numeric", month: "short", timeZone: "UTC" })
}

/**
 * Posts the daily or weekly digest to #digest as one embed card. Both cover
 * whole UTC days ending at the start of today (UTC): the day digest
 * yesterday, the week digest the 7 days before today. Fields: telemetry (new
 * projects, runtime deployments and how many ran in production, admin opens)
 * and founding (sales, refunds, disputes, seats); the weekly one adds GitHub
 * and npm counts; Vercel traffic when configured, plus top pages and
 * referrers weekly. The outside reads run in parallel, and every field is
 * kept under Discord's length limit. Does nothing while
 * `DISCORD_WEBHOOK_DIGEST` is unset.
 */
export const postDigest = internalAction({
  args: { period: v.union(v.literal("day"), v.literal("week")) },
  returns: v.null(),
  handler: async (ctx, args): Promise<null> => {
    if (!process.env[DISCORD_CHANNELS.digest]) {
      return null
    }
    const toMs = Math.floor(Date.now() / DAY_MS) * DAY_MS
    const fromMs = toMs - DIGEST_PERIOD_DAYS[args.period] * DAY_MS
    const fromDay = new Date(fromMs).toISOString().slice(0, 10)
    const toDay = new Date(toMs - 1).toISOString().slice(0, 10)
    const weekly = args.period === "week"
    const vercelSites = readVercelSites()

    const outsideReads = Promise.all([
      weekly ? readGithubField() : null,
      weekly ? readNpmField() : null,
      vercelSites.length > 0 ? readTrafficField({ fromMs, sites: vercelSites, toMs }) : null,
      weekly && vercelSites.length > 0 ? readTopField({ dimension: "requestPath", fromMs, sites: vercelSites, toMs }) : null,
      weekly && vercelSites.length > 0 ? readTopField({ dimension: "referrerHostname", fromMs, sites: vercelSites, toMs }) : null,
    ])

    let newProjects = 0
    let cursor: null | string = null
    let isDone = false
    while (!isDone) {
      const page: NewProjectsPage = await ctx.runQuery(internal.notify.digest.newProjectsPage, { cursor, fromMs, toMs })
      newProjects += page.count
      cursor = page.continueCursor
      isDone = page.isDone
    }

    const deployments = new Set<string>()
    const productionDeployments = new Set<string>()
    let adminOpens = 0
    cursor = null
    isDone = false
    while (!isDone) {
      const page: DeploymentDaysPage = await ctx.runQuery(internal.notify.digest.deploymentDaysPage, { cursor, fromDay, toDay })
      for (const row of page.rows) {
        deployments.add(row.deploymentId)
        if (row.nodeEnv === "production") {
          productionDeployments.add(row.deploymentId)
        }
        adminOpens += row.adminInitCount
      }
      cursor = page.continueCursor
      isDone = page.isDone
    }

    const founding = await ctx.runQuery(internal.notify.digest.foundingStats, { fromMs, toMs })
    const foundingEnv = readFoundingEnv()
    const seats =
      foundingEnv.seatCap === null ? `${count(founding.seatsTaken, "seat")} taken` : `**${founding.seatsTaken}** / ${foundingEnv.seatCap} seats taken`
    const [github, npm, traffic, topPages, topReferrers] = await outsideReads

    const fields: NonNullable<DiscordEmbed["fields"]> = [
      {
        inline: true,
        name: "📦 Telemetry",
        value: [
          count(newProjects, "new project"),
          `${count(deployments.size, "deployment")} · **${productionDeployments.size.toLocaleString("en-US")}** in production`,
          count(adminOpens, "admin open"),
        ].join("\n"),
      },
      {
        inline: true,
        name: foundingEnv.paddleEnvironment === "sandbox" ? "💰 Founding · 🧪 sandbox" : "💰 Founding",
        value: [`${count(founding.sales, "sale")} · ${count(founding.refunds, "refund")} · ${count(founding.disputes, "dispute")}`, seats].join("\n"),
      },
      EMPTY_COLUMN,
      ...(github !== null && npm !== null
        ? [{ inline: true, name: "🐙 GitHub", value: github }, { inline: true, name: "📥 npm, last 7 days", value: npm }, EMPTY_COLUMN]
        : []),
      ...(traffic !== null ? [{ inline: false, name: "🌐 Traffic", value: traffic }] : []),
      ...(topPages !== null && topReferrers !== null
        ? [
            { inline: false, name: "🔝 Top pages", value: topPages },
            { inline: false, name: "↗️ Top referrers", value: topReferrers },
          ]
        : []),
    ]
    const lastSection = fields.findLastIndex((field) => field !== EMPTY_COLUMN)

    const embed: DiscordEmbed = {
      color: DIGEST_COLORS[args.period],
      fields: fields.map((field, index) => {
        if (field === EMPTY_COLUMN) {
          return field
        }
        const gap = index === lastSection ? "" : SECTION_GAP
        const room = DISCORD_FIELD_VALUE_MAX - gap.length
        return { ...field, value: (field.value.length > room ? `${field.value.slice(0, room - 1)}…` : field.value) + gap }
      }),
      footer: { text: args.period === "day" ? `${fromDay} (UTC)` : `${fromDay} → ${toDay} (UTC)` },
      timestamp: new Date().toISOString(),
      title: args.period === "day" ? `📊 Daily digest · ${shortDay(fromMs)}` : `📈 Weekly digest · ${shortDay(fromMs)} – ${shortDay(toMs - 1)}`,
    }
    await sendDiscordMessage({ ctx, message: { channel: "digest", embed } })
    return null
  },
})
