import { registerRoutes } from "@convex-dev/stripe"
import { createStripeApiClient, parseStripeEvent } from "@vexcms/stripe/server"
import { httpRouter } from "convex/server"

import { TELEMETRY_MAX_BODY_BYTES, TELEMETRY_RUNTIME_EVENTS, TELEMETRY_SCHEMA_VERSION } from "~/db/constants"

import { components, internal } from "./_generated/api"
import { httpAction } from "./_generated/server"
import { createAuth } from "./auth"
import { limitAuthRequest } from "./auth/rateLimits"
import { readFoundingEnv } from "./founding/env"
import { limitTelemetryRequest } from "./telemetry/rateLimits"

const http = httpRouter()

// Auth request handler - basePath hardcoded to /api/auth for now
const authRequestHandler = httpAction(async (ctx, request) => {
  const limited = await limitAuthRequest({ ctx, request })
  if (limited) {
    return limited
  }

  // eslint-disable-next-line @typescript-eslint/no-unsafe-argument
  const auth = createAuth(ctx)
  return await auth.handler(request)
})

// Register auth routes for GET and POST
http.route({
  handler: authRequestHandler,
  method: "GET",
  pathPrefix: "/api/auth/",
})

http.route({
  handler: authRequestHandler,
  method: "POST",
  pathPrefix: "/api/auth/",
})

const telemetryEventsHandler = httpAction(async (ctx, request) => {
  const contentLength = request.headers.get("content-length")
  if (contentLength !== null && Number(contentLength) > TELEMETRY_MAX_BODY_BYTES) {
    return new Response(null, { status: 413 })
  }

  const bodyText = await request.text()
  if (new TextEncoder().encode(bodyText).length > TELEMETRY_MAX_BODY_BYTES) {
    return new Response(null, { status: 413 })
  }

  let body: unknown
  try {
    body = JSON.parse(bodyText)
  } catch {
    return new Response(null, { status: 400 })
  }

  if (typeof body !== "object" || body === null || !("schemaVersion" in body) || !("event" in body)) {
    return new Response(null, { status: 400 })
  }
  if (body.schemaVersion !== TELEMETRY_SCHEMA_VERSION) {
    return new Response(null, { status: 204 })
  }

  const resourceId =
    "projectId" in body && typeof body.projectId === "string"
      ? body.projectId
      : "deploymentId" in body && typeof body.deploymentId === "string"
        ? body.deploymentId
        : undefined

  const limited = await limitTelemetryRequest({ ctx, request, resourceId })
  if (limited) return limited

  const isRuntimeEvent = (TELEMETRY_RUNTIME_EVENTS as readonly string[]).includes(body.event as string)

  try {
    if (isRuntimeEvent) {
      await ctx.runMutation(internal.telemetry.ingest.ingestRuntimeEvent, body)
    } else {
      await ctx.runMutation(internal.telemetry.ingest.ingestCliEvent, body)
    }
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error))
    return new Response(null, { status: 400 })
  }

  return new Response(null, { status: 204 })
})

http.route({
  handler: telemetryEventsHandler,
  method: "POST",
  path: "/telemetry/events",
})

registerRoutes(http, components.stripe, {
  events: {
    "charge.dispute.closed": async (ctx, event) => {
      await ctx.runMutation(internal.founding.ingest.applyStripeEvent, { event: parseStripeEvent(event) })
    },
    "charge.dispute.created": async (ctx, event) => {
      await ctx.runMutation(internal.founding.ingest.applyStripeEvent, { event: parseStripeEvent(event) })
    },
    "charge.refunded": async (ctx, event) => {
      await ctx.runMutation(internal.founding.ingest.applyStripeEvent, { event: parseStripeEvent(event) })
    },
    "checkout.session.completed": async (ctx, event) => {
      await ctx.runMutation(internal.founding.ingest.applyStripeEvent, { event: parseStripeEvent(event) })
    },
    "radar.early_fraud_warning.created": async (ctx, event) => {
      const env = readFoundingEnv()
      if (!env.secretKey) {
        // Throw so the component answers 500 and Stripe redelivers once the
        // deployment is configured — dropping would lose the fraud warning.
        throw new Error("stripe webhook: STRIPE_SECRET_KEY is not set; cannot resolve the warning's payment intent")
      }
      // The radar event's own payload carries only `charge`, never `payment_intent`
      // (Stripe never auto-populates expandable fields on a webhook payload) — resolve
      // it once, then hand `parseStripeEvent` an event enriched with it. `charge` is
      // typed `string | Charge` only because the field is expandable; a webhook
      // delivery never expands it.
      const chargeId = typeof event.data.object.charge === "string" ? event.data.object.charge : event.data.object.charge.id
      const paymentIntentId = await createStripeApiClient({ secretKey: env.secretKey }).getChargePaymentIntentId(chargeId)
      await ctx.runMutation(internal.founding.ingest.applyStripeEvent, {
        event: parseStripeEvent({ ...event, data: { ...event.data, object: { ...event.data.object, payment_intent: paymentIntentId } } }),
      })
    },
  },
  webhookPath: "/stripe/webhook",
})

export default http
