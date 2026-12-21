import { api } from "@convex/_generated/api";
import { LIVE_PREVIEW_COOKIE, LIVE_PREVIEW_QUERY_PARAM, loadVexConfigModule } from "@vexcms/core";
import { DRAFT_MODE_BYPASS_COOKIE } from "@vexcms/next/livePreview";
import { getSessionCookie } from "better-auth/cookies";
import { fetchQuery } from "convex/nextjs";
import { type NextRequest, NextResponse } from "next/server";

import { AUTH_COOKIE_PREFIX } from "~/db/constants";

/**
 * Public-route pass for this app — the marketing-site variant. Unlike
 * base's gate-every-route-but-an-allowlist, this site's pages are public
 * content served from the CMS, so there is no session gate here. The only
 * things this proxy does: hand a request carrying `?vexLivePreview=1` off
 * to `/api/vex/live-preview` once a verified admin session backs it, and
 * (in `"deny"` mode) clear a live-preview session whose auth has expired.
 * Fails open otherwise.
 *
 * The hand-off (rather than setting a cookie directly) exists because Draft
 * Mode can only be enabled from a Route Handler/Server Action, never
 * middleware; the route handler re-verifies the session, enables Draft
 * Mode, sets the live-preview marker, and redirects back. Both the marker
 * and Next's own Draft Mode cookie are required before letting a second
 * pass through, since the marker outlives Draft Mode's own cookie.
 *
 * `admin.livePreview.expiredSessions: "deny"` re-verifies the session on
 * every request carrying either cookie and clears both if it no longer
 * verifies — the default (`"allow"`) leaves Draft Mode on until the cookies
 * expire on their own, which is not a content-secrecy gap (draft content
 * stays gated behind each query's own `readDrafts` check) but can serve a
 * stale fallback instead of the live site.
 *
 * @param request - The incoming request.
 * @returns `NextResponse.next()`, or a redirect to the Draft Mode hand-off
 *   or the expired-session disable route.
 */
export async function proxy(request: NextRequest) {
  const hasLivePreviewCookie = request.cookies.get(LIVE_PREVIEW_COOKIE)?.value === "1";
  const hasDraftBypassCookie = request.cookies.has(DRAFT_MODE_BYPASS_COOKIE);
  const hasPreviewMarker = hasLivePreviewCookie || hasDraftBypassCookie;
  const wantsHandOff = request.nextUrl.searchParams.get(LIVE_PREVIEW_QUERY_PARAM) === "1";
  const clientConfig = await loadVexConfigModule({ load: () => import("~/vex.config") });
  const expiredSessionsDeny =
    clientConfig.status === "loaded" && clientConfig.config.admin.livePreview.expiredSessions === "deny";

  if (!wantsHandOff && !(expiredSessionsDeny && hasPreviewMarker)) {
    return NextResponse.next();
  }

  const alreadyHandedOff = hasLivePreviewCookie && hasDraftBypassCookie;
  if (!expiredSessionsDeny && alreadyHandedOff) {
    return NextResponse.next();
  }

  const sessionStatus = await resolveSessionStatus(request);

  if (sessionStatus !== "authenticated") {
    if (expiredSessionsDeny && hasPreviewMarker) {
      const disableUrl = new URL("/api/vex/live-preview", request.url);
      disableUrl.searchParams.set("disable", "1");
      disableUrl.searchParams.set("redirect", request.nextUrl.pathname + request.nextUrl.search);
      return NextResponse.redirect(disableUrl);
    }
    return NextResponse.next();
  }

  if (!wantsHandOff || alreadyHandedOff) {
    return NextResponse.next();
  }

  const draftModeUrl = new URL("/api/vex/live-preview", request.url);
  draftModeUrl.searchParams.set("redirect", request.nextUrl.pathname + request.nextUrl.search);
  return NextResponse.redirect(draftModeUrl);
}

// Extract the raw token — better-auth stores "<raw_token>.<hmac_signature>"
function extractToken(cookieValue: string) {
  return cookieValue.includes(".") ? cookieValue.split(".")[0] : cookieValue;
}

// Reads and verifies the Better Auth session cookie — used by `proxy`.
async function resolveSessionStatus(
  request: NextRequest,
): Promise<"authenticated" | "unauthenticated" | "verification-failed"> {
  // Better Auth's own reader (AP-022): checks the `__Secure-` name, then the bare one.
  const sessionToken = getSessionCookie(request, { cookiePrefix: AUTH_COOKIE_PREFIX });
  if (!sessionToken) {return "unauthenticated";}

  try {
    const session = await fetchQuery(api.auth.sessions.getSessionWithUser, {
      sessionToken: extractToken(sessionToken),
    });
    return session?.user ? "authenticated" : "unauthenticated";
  } catch {
    // `proxy` treats this as "no preview" rather than an error.
    return "verification-failed";
  }
}

export const config = {
  // Allowlist, not denylist. The base template denies everything except a few
  // paths; here the public site IS the product, so the gate names the private
  // surfaces explicitly. Anything added under `(vexcms)` must be added here.
  // `admin` is excluded on purpose — its gate lives in the admin page itself,
  // not here (see the doc comment on `proxy` above). `api` (including
  // `/api/vex/live-preview`) is excluded too — the expired-session disable
  // redirect above targets that route, and intercepting it here would loop.
  matcher: ["/((?!admin|api|_next/static|_next/image|favicon.ico).*)"],
};
