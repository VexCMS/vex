import type { FoundingNotification } from "@vexcms/stripe/server"

import { TABLE_SLUG_FOUNDING_LISTINGS, TABLE_SLUG_FOUNDING_MEMBERS } from "@vexcms/stripe/collections"
import { v } from "convex/values"

import type { DiscordEmbed } from "../notify/discord"

import { internalAction } from "../_generated/server"
import { adminUrl } from "../notify/adminUrl"
import { DISCORD_COLORS, sendDiscordMessage } from "../notify/discord"
import { readFoundingEnv } from "./env"
import { foundingNotificationValidator } from "./validators"

/** `"test" | "live"` from `STRIPE_SECRET_KEY`'s prefix, or `null` when unset — there's no separate mode env var for Stripe. */
function stripeMode(secretKey: null | string): "live" | "test" | null {
  if (!secretKey) return null
  return secretKey.startsWith("sk_test_") || secretKey.startsWith("rk_test_") ? "test" : "live"
}

/** The Stripe Dashboard URL for one payment intent, `null` when no mode is configured. */
function stripeDashboardUrl(props: { mode: "live" | "test" | null; paymentIntentId: string }): null | string {
  if (!props.mode) return null
  return props.mode === "test"
    ? `https://dashboard.stripe.com/test/payments/${props.paymentIntentId}`
    : `https://dashboard.stripe.com/payments/${props.paymentIntentId}`
}

/** Each founding notification's card title and bar colour: green money in, amber money out, orange disputes, red manual fixes. */
const FOUNDING_NOTIFICATION_STYLES: Record<FoundingNotification["type"], { color: number; title: string }> = {
  dispute: { color: DISCORD_COLORS.orange, title: "⚠️ Founding dispute opened" },
  disputeReversed: { color: DISCORD_COLORS.green, title: "✅ Founding dispute reversed" },
  disputeWarning: { color: DISCORD_COLORS.orange, title: "⚠️ Founding dispute warning" },
  overCapRefundFailed: { color: DISCORD_COLORS.red, title: "🚨 Over-cap refund failed: refund it in Stripe" },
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
    footer: stripeFooter(),
    timestamp: new Date().toISOString(),
    title: `📝 Founding listing ${props.change}`,
  }
}

// The #sales card for one founding notification: titled and coloured by
// type, the amount in bold, the payment intent ID, and links to the Stripe
// dashboard and the admin's founding members list. No buyer name, no email.
function formatFoundingEmbed(notification: FoundingNotification): DiscordEmbed {
  const mode = stripeMode(readFoundingEnv().secretKey)
  const amount = formatStripeAmount(notification)
  const links = formatLinks([
    ["Stripe", stripeDashboardUrl({ mode, paymentIntentId: notification.paymentIntentId })],
    ["Admin", adminUrl({ collection: TABLE_SLUG_FOUNDING_MEMBERS })],
  ])
  return {
    ...FOUNDING_NOTIFICATION_STYLES[notification.type],
    description: [amount ? `**${amount}**` : "", `\`${notification.paymentIntentId}\``, links].filter(Boolean).join("\n"),
    footer: stripeFooter(),
    timestamp: new Date().toISOString(),
  }
}

// Joins `[label](url)` links, skipping any whose URL is `null`.
function formatLinks(links: [label: string, url: null | string][]): string {
  return links.flatMap(([label, url]) => (url ? [`[${label}](${url})`] : [])).join(" · ")
}

// Formats a Stripe amount, which arrives as an integer in the currency's
// lowest denomination (`79500` + `"usd"` → `$795.00`; `79500` + `"jpy"` →
// `¥79,500`, no division — JPY has 0 minor-unit digits). Returns `null` when
// the amount or currency is missing.
function formatStripeAmount(props: { amount: null | number; currency: null | string }): null | string {
  if (props.amount === null || props.currency === null) {
    return null
  }
  const format = new Intl.NumberFormat("en-US", { currency: props.currency, style: "currency" })
  return format.format(props.amount / 10 ** (format.resolvedOptions().maximumFractionDigits ?? 2))
}

// The card footer naming the Stripe mode, so test-mode purchases never read
// as real money.
function stripeFooter(): DiscordEmbed["footer"] {
  const mode = stripeMode(readFoundingEnv().secretKey)
  return { text: mode === "test" ? "🧪 Stripe test mode" : mode === "live" ? "Stripe live" : "Stripe not configured" }
}

/**
 * The NOTIFY hook for founding sales, refunds and disputes. Scheduled
 * fire-and-forget by `applyStripeEvent`, never awaited by the webhook. It
 * receives only the event type, payment intent ID and amount (never a
 * buyer's name or email) and posts them to #sales as a card, @mentioning the
 * developer for everything except a reversed dispute.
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
