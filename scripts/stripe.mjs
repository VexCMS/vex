/**
 * Stripe account tooling for the founding-member checkout: catalog sync, a
 * throwaway test-mode Payment Link, refunds, branding, and the go-live audit
 * over Stripe's REST API with `fetch`, no SDK.
 *
 * Usage:
 *   node --env-file=apps/www/.env.local scripts/stripe.mjs <command> --env test|live [options]
 *
 * Commands:
 *   whoami                         API root: account id, country, charges-enabled flag.
 *   catalog [--check]              Applies (or, with --check, only diffs) the git-ignored
 *                                  `.agent/docs/business/billing-catalog.json`. Products are
 *                                  matched on `metadata.vexcmsKey`; prices are matched on
 *                                  Stripe's own `lookup_key` (the idempotency handle Stripe
 *                                  recommends over metadata for prices, since prices are
 *                                  otherwise immutable). Missing entities are created; name,
 *                                  description, tax code/behavior and active/archived status
 *                                  sync to the file's. An existing price whose amount,
 *                                  currency or tax behavior differs from the file stops the
 *                                  run — prices are never repriced in place.
 *   payment-link --url <url>       Creates a throwaway Stripe Payment Link for the catalog's
 *                                  active `founding` price, redirecting to `<url>` on
 *                                  completion. A manual test aid only — production checkout
 *                                  sessions are created by `createCheckoutSession` at
 *                                  runtime, never a static Payment Link.
 *   refund <pi_...>                Full refund of a PaymentIntent (`POST /v1/refunds`), keyed
 *                                  by an `Idempotency-Key` derived from the PaymentIntent id
 *                                  so re-running the same refund twice is a no-op.
 *   brand --assets <dir>           Uploads the business icon and logo from `<dir>` via
 *                                  `POST /v1/files` (purpose `business_icon` / `business_logo`)
 *                                  and points `settings.branding.icon`/`.logo` at them via
 *                                  `POST /v1/account`. Re-running re-uploads and re-points.
 *                                  Stripe rejects the pointer update on a non-Connect
 *                                  account ("use the Dashboard") — see stripe-setup.md § 5.
 *   audit                          Read-only onboarding audit (account, catalog, tax
 *                                  settings, webhook endpoints), secrets stripped.
 *
 * The API key comes from `STRIPE_CATALOG_KEY` and must match `--env` by prefix
 * (`rk_test_`/`sk_test_` for `test`, `rk_live_`/`sk_live_` for `live` — Stripe has no
 * separate sandbox API host, unlike Paddle; the key alone decides the mode).
 * `--env live` asks for a typed confirmation on a TTY and refuses otherwise.
 *
 * Exit codes: `0` success; `1` drift under `catalog --check` or a failed API call; `2` bad usage.
 * Amounts are never printed.
 */

import fs from "node:fs"
import path from "node:path"
import readline from "node:readline/promises"
import { fileURLToPath } from "node:url"

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
const catalogPath = path.join(root, ".agent/docs/business/billing-catalog.json")
const DEFAULT_BRAND_ICON_FILE = "vex-key-ember-512.png"
const DEFAULT_BRAND_LOGO_FILE = "vexcms-wordmark-on-light-1024.png"
const API_BASE = "https://api.stripe.com/v1"
const UPLOAD_BASE = "https://files.stripe.com/v1"
const TEST_KEY_PREFIXES = ["rk_test_", "sk_test_"]
const LIVE_KEY_PREFIXES = ["rk_live_", "sk_live_"]

/**
 * Prints a message and exits.
 *
 * @param {string} message - What went wrong.
 * @param {number} [code] - Exit code, `2` for usage errors by default.
 * @returns {never}
 */
function fail(message, code = 2) {
  console.error(`stripe: ${message}`)
  process.exit(code)
}

/**
 * Parses `argv` into a command, positional arguments and `--flag [value]` options.
 *
 * @param {string[]} argv - `process.argv.slice(2)`.
 * @returns {{ command: string | undefined, positional: string[], options: Record<string, string | true> }}
 */
function parseArgs(argv) {
  const [command, ...rest] = argv
  const positional = []
  const options = {}
  for (let index = 0; index < rest.length; index++) {
    const arg = rest[index]
    if (!arg.startsWith("--")) {
      positional.push(arg)
      continue
    }
    const name = arg.slice(2)
    const next = rest[index + 1]
    if (next !== undefined && !next.startsWith("--")) {
      options[name] = next
      index++
    } else {
      options[name] = true
    }
  }
  return { command, options, positional }
}

/**
 * Flattens a nested object into Stripe's bracket-notation form fields.
 *
 * @param {Record<string, unknown>} data - The request body.
 * @returns {URLSearchParams}
 */
function toFormBody(data) {
  const params = new URLSearchParams()
  function walk(value, key) {
    if (value === undefined || value === null) {
      return
    }
    if (Array.isArray(value)) {
      value.forEach((item, index) => walk(item, `${key}[${index}]`))
    } else if (typeof value === "object") {
      for (const [childKey, childValue] of Object.entries(value)) {
        walk(childValue, `${key}[${childKey}]`)
      }
    } else {
      params.append(key, String(value))
    }
  }
  for (const [key, value] of Object.entries(data)) {
    walk(value, key)
  }
  return params
}

/**
 * Builds a REST client bound to one API key.
 *
 * @param {{ apiKey: string }} props - The restricted catalog key.
 * @returns {{ request: (method: string, pathname: string, body?: Record<string, unknown>, options?: { idempotencyKey?: string }) => Promise<any>, listAll: (pathname: string) => Promise<any[]>, uploadFile: (props: { purpose: string, filePath: string }) => Promise<any> }}
 */
function createClient(props) {
  async function request(method, pathname, body, options = {}) {
    const url = pathname.startsWith("http") ? pathname : `${API_BASE}${pathname}`
    const response = await fetch(url, {
      body: body === undefined ? undefined : toFormBody(body).toString(),
      headers: {
        Authorization: `Bearer ${props.apiKey}`,
        ...(body === undefined ? {} : { "Content-Type": "application/x-www-form-urlencoded" }),
        ...(options.idempotencyKey ? { "Idempotency-Key": options.idempotencyKey } : {}),
      },
      method,
    })
    const text = await response.text()
    const json = text ? JSON.parse(text) : {}
    if (!response.ok) {
      const error = json.error ?? {}
      throw new Error(`${method} ${pathname} → ${response.status} ${error.type ?? ""}: ${error.message ?? text}`)
    }
    return json
  }

  async function listAll(pathname) {
    const items = []
    const url = new URL(pathname.startsWith("http") ? pathname : `${API_BASE}${pathname}`)
    for (;;) {
      const page = await request("GET", url.toString())
      items.push(...page.data)
      if (!page.has_more || page.data.length === 0) {
        break
      }
      url.searchParams.set("starting_after", page.data[page.data.length - 1].id)
    }
    return items
  }

  async function uploadFile(uploadProps) {
    const form = new FormData()
    form.append("purpose", uploadProps.purpose)
    const bytes = fs.readFileSync(uploadProps.filePath)
    form.append("file", new Blob([bytes], { type: "image/png" }), path.basename(uploadProps.filePath))
    const response = await fetch(`${UPLOAD_BASE}/files`, {
      body: form,
      headers: { Authorization: `Bearer ${props.apiKey}` },
      method: "POST",
    })
    const text = await response.text()
    const json = text ? JSON.parse(text) : {}
    if (!response.ok) {
      const error = json.error ?? {}
      throw new Error(`POST /files → ${response.status} ${error.type ?? ""}: ${error.message ?? text}`)
    }
    return json
  }

  return { listAll, request, uploadFile }
}

/**
 * Asks for a typed confirmation before any `--env live` run.
 *
 * @returns {Promise<void>}
 */
async function confirmLive() {
  if (!process.stdin.isTTY) {
    fail("--env live needs an interactive terminal to confirm")
  }
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout })
  const answer = await rl.question('This changes the LIVE Stripe account. Type "live" to continue: ')
  rl.close()
  if (answer.trim() !== "live") {
    fail("aborted")
  }
}

/**
 * Reads the git-ignored catalog definition.
 *
 * @returns {{ products: Array<{ key: string, name: string, description: string, taxCode: string, status: "active" | "archived", imageUrl?: string | null, prices: Array<{ key: string, lookupKey: string, name?: string | null, description: string, amount: number, currency: string, taxBehavior: "inclusive" | "exclusive", status: "active" | "archived" }> }> }}
 */
function readCatalog() {
  if (!fs.existsSync(catalogPath)) {
    fail(`missing ${path.relative(root, catalogPath)} (git-ignored; its shape mirrors scripts/paddle.mjs's catalog file with lookupKey + taxCode per price)`)
  }
  return JSON.parse(fs.readFileSync(catalogPath, "utf8"))
}

/**
 * Indexes remote products by `metadata.vexcmsKey`.
 *
 * @param {any[]} products - Products from the API.
 * @returns {Map<string, any>}
 */
function byVexcmsKey(products) {
  const map = new Map()
  for (const product of products) {
    const key = product.metadata?.vexcmsKey
    if (typeof key === "string") {
      map.set(key, product)
    }
  }
  return map
}

/**
 * Indexes remote prices by Stripe's own `lookup_key`.
 *
 * @param {any[]} prices - Prices from the API.
 * @returns {Map<string, any>}
 */
function byLookupKey(prices) {
  const map = new Map()
  for (const price of prices) {
    if (typeof price.lookup_key === "string") {
      map.set(price.lookup_key, price)
    }
  }
  return map
}

/**
 * Lists every product and price, active and archived (Stripe's list endpoints return
 * both unless filtered by `active`).
 *
 * @param {ReturnType<typeof createClient>} client - REST client.
 * @returns {Promise<{ products: Map<string, any>, prices: Map<string, any> }>}
 */
async function readRemoteCatalog(client) {
  const [products, prices] = await Promise.all([client.listAll("/products?limit=100"), client.listAll("/prices?limit=100")])
  return { prices: byLookupKey(prices), products: byVexcmsKey(products) }
}

/**
 * `catalog`: creates missing products/prices and aligns status, name, description, tax
 * code and tax behavior, or only reports drift.
 *
 * @param {ReturnType<typeof createClient>} client - REST client.
 * @param {{ check: boolean }} props - `check` reports drift without writing.
 * @returns {Promise<void>}
 */
async function runCatalog(client, props) {
  const catalog = readCatalog()
  const remote = await readRemoteCatalog(client)
  const drift = []
  const ids = {}

  for (const product of catalog.products) {
    const wantsActiveProduct = product.status === "active"
    let remoteProduct = remote.products.get(product.key)
    if (!remoteProduct) {
      drift.push(`product ${product.key}: missing`)
      if (!props.check) {
        remoteProduct = await client.request("POST", "/products", {
          active: wantsActiveProduct,
          description: product.description,
          images: product.imageUrl ? [product.imageUrl] : undefined,
          metadata: { vexcmsKey: product.key },
          name: product.name,
          tax_code: product.taxCode,
        })
      }
    } else if (
      remoteProduct.name !== product.name ||
      (remoteProduct.description ?? null) !== (product.description ?? null) ||
      (remoteProduct.tax_code ?? null) !== (product.taxCode ?? null) ||
      remoteProduct.active !== wantsActiveProduct
    ) {
      drift.push(`product ${product.key}: name, description, tax code or status differs`)
      if (!props.check) {
        await client.request("POST", `/products/${remoteProduct.id}`, {
          active: wantsActiveProduct,
          description: product.description,
          name: product.name,
          tax_code: product.taxCode,
        })
      }
    }
    if (remoteProduct) {
      ids[product.key] = remoteProduct.id
    }

    for (const price of product.prices) {
      const wantsActivePrice = price.status === "active"
      let remotePrice = remote.prices.get(price.lookupKey)
      if (remotePrice && (remotePrice.unit_amount !== price.amount || remotePrice.currency !== price.currency || remotePrice.tax_behavior !== price.taxBehavior)) {
        fail(`price ${price.key}: amount, currency or tax behavior differs from the catalog file; fix it by hand, the script never reprices`, 1)
      }
      if (!remotePrice) {
        drift.push(`price ${price.key}: missing`)
        if (!props.check && remoteProduct) {
          remotePrice = await client.request("POST", "/prices", {
            active: wantsActivePrice,
            currency: price.currency,
            lookup_key: price.lookupKey,
            metadata: { vexcmsKey: price.key },
            nickname: price.name ?? undefined,
            product: remoteProduct.id,
            tax_behavior: price.taxBehavior,
            unit_amount: price.amount,
          })
        }
      } else {
        if (remotePrice.active !== wantsActivePrice || (remotePrice.nickname ?? null) !== (price.name ?? null)) {
          drift.push(`price ${price.key}: ${remotePrice.active ? "active" : "archived"} → ${price.status}`)
          if (!props.check) {
            await client.request("POST", `/prices/${remotePrice.id}`, {
              active: wantsActivePrice,
              nickname: price.name ?? "",
            })
          }
        }
      }
      if (remotePrice) {
        ids[price.key] = remotePrice.id
      }
    }
  }

  console.log(drift.length === 0 ? "catalog: no drift" : `catalog: ${props.check ? "drift" : "applied"}\n  ${drift.join("\n  ")}`)
  console.log(JSON.stringify(ids, null, 2))
  if (props.check && drift.length > 0) {
    process.exit(1)
  }
}

/**
 * `payment-link`: a throwaway test aid — a Stripe Payment Link for the catalog's active
 * `founding` price, redirecting to `props.url` on completion.
 *
 * @param {ReturnType<typeof createClient>} client - REST client.
 * @param {{ url: string }} props - The post-completion redirect URL.
 * @returns {Promise<void>}
 */
async function runPaymentLink(client, props) {
  const catalog = readCatalog()
  const founding = catalog.products.find((product) => product.key === "founding")
  if (!founding) {
    fail("no 'founding' product in the catalog file", 1)
  }
  const price = founding.prices.find((entry) => entry.status === "active")
  if (!price) {
    fail("no active price on the founding product", 1)
  }
  const remotePrices = await client.listAll(`/prices?lookup_keys[]=${encodeURIComponent(price.lookupKey)}&limit=1`)
  const remotePrice = remotePrices[0]
  if (!remotePrice) {
    fail(`price ${price.key} doesn't exist remotely yet; run catalog first`, 1)
  }
  const link = await client.request("POST", "/payment_links", {
    after_completion: { redirect: { url: props.url }, type: "redirect" },
    line_items: [{ price: remotePrice.id, quantity: 1 }],
  })
  console.log(`payment-link: ${link.url}`)
}

/**
 * `refund`: full refund of a PaymentIntent, idempotent per PaymentIntent id.
 *
 * @param {ReturnType<typeof createClient>} client - REST client.
 * @param {{ paymentIntentId: string }} props - The PaymentIntent to refund.
 * @returns {Promise<void>}
 */
async function runRefund(client, props) {
  const refund = await client.request("POST", "/refunds", { payment_intent: props.paymentIntentId }, { idempotencyKey: `refund:${props.paymentIntentId}` })
  console.log(`refund: ${refund.id} ${refund.status}`)
}

/**
 * Finds the largest `vexcms-wordmark-on-light-*.png` in a directory, by filename's
 * numeric suffix, when the default logo filename isn't present.
 *
 * @param {string} dir - The assets directory.
 * @returns {string | undefined} The chosen filename, or `undefined` if none match.
 */
function findLargestWordmark(dir) {
  const candidates = fs
    .readdirSync(dir)
    .filter((name) => /^vexcms-wordmark-on-light-\d+\.png$/.test(name))
    .map((name) => ({ name, size: Number(name.match(/-(\d+)\.png$/)[1]) }))
    .sort((a, b) => b.size - a.size)
  return candidates[0]?.name
}

/**
 * `brand`: uploads the business icon and logo and points the account's branding at
 * them. Re-running re-uploads and re-points — fine, Stripe keeps the old file objects
 * but only the account's current pointer matters.
 *
 * @param {ReturnType<typeof createClient>} client - REST client.
 * @param {{ assetsDir: string }} props - The local directory holding the PNGs.
 * @returns {Promise<void>}
 */
async function runBrand(client, props) {
  if (!fs.existsSync(props.assetsDir)) {
    fail(`assets directory not found: ${props.assetsDir}`, 1)
  }
  const iconPath = path.join(props.assetsDir, DEFAULT_BRAND_ICON_FILE)
  if (!fs.existsSync(iconPath)) {
    fail(`icon file not found: ${iconPath}`, 1)
  }
  let logoFile = DEFAULT_BRAND_LOGO_FILE
  if (!fs.existsSync(path.join(props.assetsDir, logoFile))) {
    logoFile = findLargestWordmark(props.assetsDir)
    if (!logoFile) {
      fail(`no vexcms-wordmark-on-light-*.png found in ${props.assetsDir}`, 1)
    }
  }
  const logoPath = path.join(props.assetsDir, logoFile)

  const [icon, logo] = await Promise.all([
    client.uploadFile({ filePath: iconPath, purpose: "business_icon" }),
    client.uploadFile({ filePath: logoPath, purpose: "business_logo" }),
  ])
  await client.request("POST", "/account", {
    settings: { branding: { icon: icon.id, logo: logo.id } },
  })
  console.log(`brand: icon ${icon.id} (${path.basename(iconPath)}), logo ${logo.id} (${path.basename(logoPath)})`)
}

/**
 * `audit`: the read-only onboarding audit, secrets stripped.
 *
 * @param {ReturnType<typeof createClient>} client - REST client.
 * @returns {Promise<void>}
 */
async function runAudit(client) {
  async function check(fn) {
    try {
      return { ok: true, value: await fn() }
    } catch (error) {
      return { error: String(error), ok: false }
    }
  }
  const report = {
    account: await check(async () => {
      const account = await client.request("GET", "/account")
      return { chargesEnabled: account.charges_enabled, country: account.country, detailsSubmitted: account.details_submitted, id: account.id }
    }),
    catalog: await check(async () => (await client.listAll("/products?limit=100")).map((product) => ({ active: product.active, id: product.id, name: product.name }))),
    tax_settings: await check(async () => {
      const settings = await client.request("GET", "/tax/settings")
      return { status: settings.status }
    }),
    webhook_endpoints: await check(async () =>
      (await client.listAll("/webhook_endpoints?limit=100")).map((endpoint) => ({ enabledEvents: endpoint.enabled_events, id: endpoint.id, status: endpoint.status, url: endpoint.url })),
    ),
  }
  console.log(JSON.stringify(report, null, 2))
}

const { command, options, positional } = parseArgs(process.argv.slice(2))
const environment = options.env
if (!command) {
  fail("usage: scripts/stripe.mjs <command> --env test|live (see the file header)")
}
if (environment !== "test" && environment !== "live") {
  fail("--env test|live is required")
}
const apiKey = process.env.STRIPE_CATALOG_KEY
if (!apiKey) {
  fail("STRIPE_CATALOG_KEY is not set (run with --env-file=apps/www/.env.local)")
}
const expectedPrefixes = environment === "test" ? TEST_KEY_PREFIXES : LIVE_KEY_PREFIXES
if (!expectedPrefixes.some((prefix) => apiKey.startsWith(prefix))) {
  fail(`STRIPE_CATALOG_KEY is not a ${environment} key`)
}
if (environment === "live" && command !== "whoami" && command !== "audit") {
  await confirmLive()
}
const client = createClient({ apiKey })

switch (command) {
  case "whoami": {
    const account = await client.request("GET", "/account")
    console.log(JSON.stringify({ chargesEnabled: account.charges_enabled, country: account.country, id: account.id, mode: environment }, null, 2))
    break
  }
  case "catalog":
    await runCatalog(client, { check: options.check === true })
    break
  case "payment-link":
    if (typeof options.url !== "string") {
      fail("payment-link needs --url <redirectUrl>")
    }
    await runPaymentLink(client, { url: options.url })
    break
  case "refund":
    if (!positional[0]?.startsWith("pi_")) {
      fail("refund needs a PaymentIntent id (pi_...)")
    }
    await runRefund(client, { paymentIntentId: positional[0] })
    break
  case "brand":
    if (typeof options.assets !== "string") {
      fail("brand needs --assets <dir> (the local brand-assets PNG folder)")
    }
    await runBrand(client, { assetsDir: options.assets })
    break
  case "audit":
    await runAudit(client)
    break
  default:
    fail(`unknown command ${command}`)
}
