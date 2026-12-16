import type { FoundingNotification, PaddleEnvironment } from "@vexcms/paddle/server"

import { TABLE_SLUG_FOUNDING_LISTINGS, TABLE_SLUG_FOUNDING_MEMBERS } from "@vexcms/paddle/collections"
import { v } from "convex/values"

import type { DiscordEmbed } from "../notify/discord"

import { internalAction } from "../_generated/server"
import { adminUrl } from "../notify/adminUrl"
import { DISCORD_COLORS, sendDiscordMessage } from "../notify/discord"
import { readFoundingEnv } from "./env"
import { foundingNotificationValidator } from "./validators"

/** Paddle dashboard origin per environment. */
const PADDLE_DASHBOARD_URLS: Record<PaddleEnvironment, string> = {
  production: "https://vendors.paddle.com",
  sandbox: "https://sandbox-vendors.paddle.com",
}

/** Each founding notification's card title and bar colour: green money in, amber money out, orange disputes, red manual fixes. */
const FOUNDING_NOTIFICATION_STYLES: Record<FoundingNotification["type"], { color: number; title: string }> = {
  dispute: { color: DISCORD_COLORS.orange, title: "⚠️ Founding dispute opened" },
  disputeReversed: { color: DISCORD_COLORS.green, title: "✅ Founding dispute reversed" },
  disputeWarning: { color: DISCORD_COLORS.orange, title: "⚠️ Founding dispute warning" },
  emailFetchFailed: { color: DISCORD_COLORS.red, title: "🚨 Buyer email lookup failed: copy it from Paddle" },
  overCapRefundFailed: { color: DISCORD_COLORS.red, title: "🚨 Over-cap refund failed: refund it in Paddle" },
  partialRefund: { color: DISCORD_COLORS.amber, title: "↩️ Founding partial refund" },
  refund: { color: DISCORD_COLORS.amber, title: "↩️ Founding refund" },
  sale: { color: DISCORD_COLORS.green, title: "💰 Founding sale" },
}

/**
 * The #sales card when a founding member's public listing name is added,
 * changed, or removed by self-service opt-out, so the developer can check
 * it on the admin list. The name itself stays out of Discord.
 *
 * @param props.change - Whether the listing is new, renamed, or removed.
 * @returns The card.
 */
export function formatFoundingListingEmbed(props: { change: "added" | "removed" | "renamed" }): DiscordEmbed {
  const reviewUrl = adminUrl({ collection: TABLE_SLUG_FOUNDING_LISTINGS })
  return {
    color: DISCORD_COLORS.grey,
    description: reviewUrl ? `A public name changed on /founding. [Review it](${reviewUrl})` : "A public name changed on /founding.",
    footer: paddleFooter(),
    timestamp: new Date().toISOString(),
    title: `📝 Founding listing ${props.change}`,
  }
}

/**
 * The #sales card for one founding notification: titled and coloured by type,
 * the amount in bold, the transaction ID, and links to the Paddle transaction
 * and the admin's founding members list. No buyer name and no email, ever.
 */
function formatFoundingEmbed(notification: FoundingNotification): DiscordEmbed {
  const environment = readFoundingEnv().paddleEnvironment
  const amount = formatPaddleAmount(notification)
  const links = formatLinks([
    ["Paddle", environment ? `${PADDLE_DASHBOARD_URLS[environment]}/transactions-v2/${notification.transactionId}` : null],
    ["Admin", adminUrl({ collection: TABLE_SLUG_FOUNDING_MEMBERS })],
  ])
  return {
    ...FOUNDING_NOTIFICATION_STYLES[notification.type],
    description: [amount ? `**${amount}**` : "", `\`${notification.transactionId}\``, links].filter(Boolean).join("\n"),
    footer: paddleFooter(),
    timestamp: new Date().toISOString(),
  }
}

/** Joins `[label](url)` links, skipping any whose URL is `null`. */
function formatLinks(links: [label: string, url: null | string][]): string {
  return links.flatMap(([label, url]) => (url ? [`[${label}](${url})`] : [])).join(" · ")
}

/**
 * Formats a Paddle amount, which arrives in the currency's lowest
 * denomination (`"4900"` USD → `$49.00`; `"4900"` JPY → `¥4,900`).
 *
 * @returns The formatted amount, or `null` when the amount or currency is missing.
 */
function formatPaddleAmount(props: { amount: null | string; currency: null | string }): null | string {
  if (props.amount === null || props.currency === null) {
    return null
  }
  const format = new Intl.NumberFormat("en-US", { currency: props.currency, style: "currency" })
  return format.format(Number(props.amount) / 10 ** (format.resolvedOptions().maximumFractionDigits ?? 2))
}

/** The card footer naming the Paddle environment, so sandbox purchases never read as real money. */
function paddleFooter(): DiscordEmbed["footer"] {
  const environment = readFoundingEnv().paddleEnvironment
  return { text: environment === "sandbox" ? "🧪 Paddle sandbox" : environment === "production" ? "Paddle live" : "Paddle not configured" }
}

/**
 * The NOTIFY hook for founding sales, refunds and disputes. Scheduled
 * fire-and-forget by `applyPaddleEvent` and the Paddle API retries, never
 * awaited by the webhook. It receives only the event type, transaction ID and
 * amount (never a buyer's name or email) and posts them to #sales as a card,
 * @mentioning the developer for everything except a reversed dispute.
 */
export const notifyFoundingEvent = internalAction({
  args: foundingNotificationValidator,
  returns: v.null(),
  handler: async (ctx, args) => {
    await sendDiscordMessage({
      ctx,
      message: { channel: "sales", embed: formatFoundingEmbed(args), mention: args.type !== "disputeReversed" },
    })
    return null
  },
})
