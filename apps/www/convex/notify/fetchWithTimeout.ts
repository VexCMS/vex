/** How long one outbound notify or digest request may take before it counts as failed. */
export const FETCH_TIMEOUT_MS = 10_000

/**
 * `fetch` that aborts after {@link FETCH_TIMEOUT_MS}, so a hung request
 * fails (and is retried or reported) instead of holding the action until
 * Convex stops it.
 *
 * @param props.url - The request URL.
 * @param props.init - Request options; any `signal` is replaced.
 * @returns The response.
 * @throws The abort reason (`timed out after 10s`) on a timeout, or the network error.
 */
export async function fetchWithTimeout(props: { init?: RequestInit; url: string | URL }): Promise<Response> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(new Error(`timed out after ${FETCH_TIMEOUT_MS / 1000}s`)), FETCH_TIMEOUT_MS)
  try {
    return await fetch(props.url, { ...props.init, signal: controller.signal })
  } finally {
    clearTimeout(timer)
  }
}
