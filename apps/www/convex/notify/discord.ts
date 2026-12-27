import type { Infer } from "convex/values"

import { v } from "convex/values"

import type { ActionCtx, MutationCtx } from "../_generated/server"

import { internal } from "../_generated/api"
import { internalAction } from "../_generated/server"
import { fetchWithTimeout } from "./fetchWithTimeout"
import { notifyRateLimiter, type NotifyRateLimitName } from "./rateLimits"

/** Each Discord channel www posts to, mapped to the Convex env var holding that channel's webhook URL. */
export const DISCORD_CHANNELS = {
  digest: "DISCORD_WEBHOOK_DIGEST",
  sales: "DISCORD_WEBHOOK_SALES",
  telemetry: "DISCORD_WEBHOOK_TELEMETRY",
} as const

/**
 * The webhook URL a channel posts to, or `undefined` when it posts nothing:
 * its env var is unset, or `DISCORD_NOTIFICATIONS_DISABLED` is `"true"`. The
 * kill switch silences a deployment (dev, a stray copy) without removing its
 * webhook URLs.
 *
 * @param channel - The channel to post to.
 * @returns The channel's webhook URL, or `undefined` when posts are off.
 */
export function readDiscordWebhookUrl(channel: keyof typeof DISCORD_CHANNELS): string | undefined {
  if (process.env.DISCORD_NOTIFICATIONS_DISABLED === "true") {
    return undefined
  }
  return process.env[DISCORD_CHANNELS[channel]]
}

/** Delay before each retry of a post Discord rate-limited or failed to accept: 1 min, 10 min, 1 h. */
const RETRY_DELAYS_MS = [60_000, 600_000, 3_600_000] as const

/** Discord's `SUPPRESS_EMBEDS` message flag: links stay links instead of unfurling into previews. Never set on a post that carries its own embed, which the flag would hide. */
const SUPPRESS_EMBEDS_FLAG = 1 << 2

/** Card bar colours shared by every post (Discord's own palette). */
export const DISCORD_COLORS = {
  amber: 0xfee75c,
  blurple: 0x5865f2,
  green: 0x57f287,
  grey: 0x99aab5,
  orange: 0xe67e22,
  red: 0xed4245,
} as const

/** Convex validator for one Discord embed card: coloured bar, title, then optional text, labelled fields and footer. */
export const discordEmbedValidator = v.object({
  color: v.number(),
  description: v.optional(v.string()),
  fields: v.optional(v.array(v.object({ inline: v.boolean(), name: v.string(), value: v.string() }))),
  footer: v.optional(v.object({ text: v.string() })),
  timestamp: v.string(),
  title: v.string(),
})

/** One Discord embed card. */
export type DiscordEmbed = Infer<typeof discordEmbedValidator>

/** Convex validator for one Discord post: the channel, its text and/or embed, and whether it @mentions the developer. */
export const discordMessageValidator = v.object({
  attempt: v.optional(v.number()),
  channel: v.union(v.literal("digest"), v.literal("sales"), v.literal("telemetry")),
  content: v.optional(v.string()),
  embed: v.optional(discordEmbedValidator),
  mention: v.optional(v.boolean()),
})

/** One Discord post: `content`, `embed` or both. `attempt` counts retries and is set only by the retry path. */
export type DiscordMessage = Infer<typeof discordMessageValidator>

/**
 * Posts one message to a Discord channel through the channel's webhook, from
 * an action. Nothing posts while {@link readDiscordWebhookUrl} finds no URL
 * (the channel's env var unset, or `DISCORD_NOTIFICATIONS_DISABLED=true`). A post
 * without an embed suppresses link previews. Discord may resolve no mention
 * except `DISCORD_MENTION_USER_ID`, which `mention: true` prepends when set.
 * A 429 is retried after Discord's `retry_after`; a 5xx or a network error
 * after 1 min, 10 min and 1 h, each retry scheduled as
 * {@link postDiscordMessage}. Any other 4xx (a deleted webhook answers 404)
 * and the last failed retry drop the post with one `console.error` line,
 * which never contains the webhook URL.
 *
 * @param props.ctx - The calling action's context, used to schedule retries.
 * @param props.message - What to post, and where.
 */
export async function sendDiscordMessage(props: { ctx: ActionCtx; message: DiscordMessage }): Promise<void> {
  const { message } = props
  const webhookUrl = readDiscordWebhookUrl(message.channel)
  if (!webhookUrl) {
    return
  }
  const mentionUserId = message.mention ? process.env.DISCORD_MENTION_USER_ID : undefined
  const content = [mentionUserId ? `<@${mentionUserId}>` : "", message.content ?? ""].filter(Boolean).join(" ")
  const url = new URL(webhookUrl)
  url.searchParams.set("wait", "true")
  const attempt = message.attempt ?? 0

  let failure: string
  let retryAfterMs: number | undefined
  try {
    const response = await fetchWithTimeout({
      init: {
        body: JSON.stringify({
          allowed_mentions: mentionUserId ? { parse: [], users: [mentionUserId] } : { parse: [] },
          ...(content ? { content } : {}),
          ...(message.embed ? { embeds: [message.embed] } : { flags: SUPPRESS_EMBEDS_FLAG }),
        }),
        headers: { "content-type": "application/json" },
        method: "POST",
      },
      url,
    })
    if (response.ok) {
      return
    }
    if (response.status !== 429 && response.status < 500) {
      console.error(`discord ${message.channel} post dropped: HTTP ${response.status}`)
      return
    }
    failure = `HTTP ${response.status}`
    retryAfterMs = response.status === 429 ? await readRetryAfterMs(response) : undefined
  } catch (error) {
    failure = error instanceof Error ? error.message : String(error)
  }

  const delay = RETRY_DELAYS_MS[attempt]
  if (delay === undefined) {
    console.error(`discord ${message.channel} post dropped after ${attempt + 1} attempts: ${failure}`)
    return
  }
  await props.ctx.scheduler.runAfter(retryAfterMs ?? delay, internal.notify.discord.postDiscordMessage, {
    ...message,
    attempt: attempt + 1,
  })
}

// Reads how long Discord asked us to wait after a 429: the body's
// `retry_after` (seconds), else the `Retry-After` header. At least 1s;
// `undefined` when neither is readable.
async function readRetryAfterMs(response: Response): Promise<number | undefined> {
  const body: unknown = await response.json().catch(() => null)
  const fromBody = typeof body === "object" && body !== null && "retry_after" in body ? Number(body.retry_after) : Number.NaN
  const seconds = Number.isFinite(fromBody) ? fromBody : Number(response.headers.get("retry-after") ?? Number.NaN)
  return Number.isFinite(seconds) ? Math.max(1000, Math.ceil(seconds * 1000)) : undefined
}

/**
 * {@link sendDiscordMessage} as a schedulable function, for
 * {@link scheduleDiscordMessage} and for retries.
 */
export const postDiscordMessage = internalAction({
  args: discordMessageValidator,
  returns: v.null(),
  handler: async (ctx, args) => {
    await sendDiscordMessage({ ctx, message: args })
    return null
  },
})

/**
 * Schedules {@link postDiscordMessage} from a mutation, fire-and-forget, so a
 * slow or failing Discord never holds up the mutation or the webhook response
 * around it. Schedules nothing while {@link readDiscordWebhookUrl} finds no
 * URL, so deployments without Discord don't run a no-op action per event. With
 * `rateLimit`, a post over that {@link notifyRateLimiter} cap is skipped.
 *
 * @param props.ctx - The calling mutation's context.
 * @param props.message - What to post, and where.
 * @param props.rateLimit - The cap to spend, and its key when it is per resource.
 */
export async function scheduleDiscordMessage(props: {
  ctx: MutationCtx
  message: DiscordMessage
  rateLimit?: { key?: string; name: NotifyRateLimitName }
}): Promise<void> {
  if (!readDiscordWebhookUrl(props.message.channel)) {
    return
  }
  if (props.rateLimit) {
    const { ok } = await notifyRateLimiter.limit(props.ctx, props.rateLimit.name, props.rateLimit.key === undefined ? {} : { key: props.rateLimit.key })
    if (!ok) {
      return
    }
  }
  await props.ctx.scheduler.runAfter(0, internal.notify.discord.postDiscordMessage, props.message)
}
