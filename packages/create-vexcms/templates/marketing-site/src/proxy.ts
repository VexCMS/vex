import { api } from "@convex/_generated/api";
import { LIVE_PREVIEW_COOKIE, LIVE_PREVIEW_QUERY_PARAM, loadVexConfigModule } from "@vexcms/core";
import { DRAFT_MODE_BYPASS_COOKIE } from "@vexcms/next/livePreview";
import { getSessionCookie } from "better-auth/cookies";
import { fetchQuery } from "convex/nextjs";
import { type NextRequest, NextResponse } from "next/server";

import { AUTH_COOKIE_PREFIX } from "~/db/constants";

/**
 * Public-route pass for this app. Fails **open** (an unauthenticated or
 * unverifiable request renders the page normally) except when a live-preview
 * cookie is present and `admin.livePreview.expiredSessions` is `"deny"`, in
 * which case an expired session gets redirected to disable preview and
 * reload published. A `?vexLivePreview=1` request hands off to
 * `/api/vex/live-preview` to enable Next.js Draft Mode once a verified
 * admin session backs it.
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

function extractToken(cookieValue: string) {
  return cookieValue.includes(".") ? cookieValue.split(".")[0] : cookieValue;
}

async function resolveSessionStatus(
  request: NextRequest,
): Promise<"authenticated" | "unauthenticated" | "verification-failed"> {
  const sessionToken = getSessionCookie(request, { cookiePrefix: AUTH_COOKIE_PREFIX });
  if (!sessionToken) {return "unauthenticated";}

  try {
    const session = await fetchQuery(api.auth.sessions.getSessionWithUser, {
      sessionToken: extractToken(sessionToken),
    });
    return session?.user ? "authenticated" : "unauthenticated";
  } catch {
    return "verification-failed";
  }
}

export const config = {
  matcher: ["/((?!admin|api|_next/static|_next/image|favicon.ico).*)"],
};
