import type { PaddleEnvironment, PaddleIpAllowlist } from "@vexcms/paddle/server"
import type { ActionMeta } from "convex/server"

import { createPaddleIpAllowlist } from "@vexcms/paddle/server"

/** One allowlist per environment, kept at module scope so a warm isolate reuses the fetched list. */
const allowlists: Partial<Record<PaddleEnvironment, PaddleIpAllowlist>> = {}

/**
 * Whether the HTTP request being handled came from one of Paddle's webhook
 * addresses for `PADDLE_ENV` (`sandbox` and `production` lists differ). The
 * source is Convex's request metadata, never a client-supplied header.
 *
 * @param props.meta - The HTTP action's `ctx.meta`.
 * @param props.environment - `PADDLE_ENV`; `null` refuses every source.
 * @returns Whether to accept the request.
 * @throws When Paddle's list can't be fetched and no earlier copy exists.
 */
export async function isPaddleWebhookSource(props: { environment: null | PaddleEnvironment; meta: ActionMeta }): Promise<boolean> {
  if (props.environment === null) {
    console.error("paddle webhook: PADDLE_ENV is not set; refusing every source")
    return false
  }
  const { ip } = await props.meta.getRequestMetadata()
  const allowlist = (allowlists[props.environment] ??= createPaddleIpAllowlist({ environment: props.environment }))
  const allowed = await allowlist.allows(ip)
  if (!allowed) {
    console.warn(`paddle webhook: refused source ${ip ?? "unknown"}`)
  }
  return allowed
}
