import { api } from "@convex/_generated/api";
import { LIVE_PREVIEW_COOKIE, LIVE_PREVIEW_QUERY_PARAM, loadVexConfigModule } from "@vexcms/core";
import { DRAFT_MODE_BYPASS_COOKIE } from "@vexcms/next/livePreview";
import { getSessionCookie } from "better-auth/cookies";
import { fetchQuery } from "convex/nextjs";
import { type NextRequest, NextResponse } from "next/server";

import { AUTH_COOKIE_PREFIX } from "~/db/constants";

const SESSION_COOKIES = {
  https: `__Secure-${AUTH_COOKIE_PREFIX}.session_token`,
  http: `${AUTH_COOKIE_PREFIX}.session_token`,
} as const;

const ALWAYS_ALLOWED: Record<string, true> = { "/": true, "/unauthorized": true };

/**
 * Session gate for every route except the public ones in `config.matcher`,
 * plus the live-preview hand-off.
 *
 * Fails closed on guarded routes: if the session cannot be verified, the
 * request is redirected rather than served. No/invalid session goes to
 * `/auth/sign-in` (clearing the stale cookie); a verification failure (e.g.
 * Convex unreachable) goes to `/unauthorized` with cookies left intact.
 *
 * @param request - The incoming request.
 * @returns A redirect to the Draft Mode hand-off, the expired-session disable
 *   route, sign-in, or the unauthorized page; otherwise `NextResponse.next()`.
 */
export async function proxy(request: NextRequest) {
  const isAlwaysAllowed = ALWAYS_ALLOWED[request.nextUrl.pathname] === true;
  const hasPreviewMarker = hasAnyPreviewCookie(request);
  const isPreviewHandOff =
    request.nextUrl.searchParams.get(LIVE_PREVIEW_QUERY_PARAM) === "1" &&
    !hasPreviewHandOffCookies(request);
  const clientConfig = await loadVexConfigModule({ load: () => import("~/vex.config") });
  const expiredSessionsDeny =
    clientConfig.status === "loaded" && clientConfig.config.admin.livePreview.expiredSessions === "deny";

  if (isAlwaysAllowed && !isPreviewHandOff && !(expiredSessionsDeny && hasPreviewMarker)) {
    return NextResponse.next();
  }

  const sessionStatus = await resolveSessionStatus(request);
  if (expiredSessionsDeny && hasPreviewMarker && sessionStatus === "unauthenticated") {
    return redirectToDisableLivePreview(request);
  }
  if (isPreviewHandOff && sessionStatus === "authenticated") {
    return redirectToDraftModeRoute(request);
  }
  if (isAlwaysAllowed) {
    return NextResponse.next();
  }
  if (sessionStatus === "unauthenticated") {
    return redirectToSignIn(request);
  }
  if (sessionStatus === "verification-failed") {
    return redirectToUnauthorized(request);
  }
  return NextResponse.next();
}

async function resolveSessionStatus(
  request: NextRequest,
): Promise<"authenticated" | "unauthenticated" | "verification-failed"> {
  const sessionToken = getSessionCookie(request, { cookiePrefix: AUTH_COOKIE_PREFIX });
  if (!sessionToken) return "unauthenticated";

  try {
    const session = await fetchQuery(api.auth.sessions.getSessionWithUser, {
      sessionToken: extractToken(sessionToken),
    });
    return session?.user ? "authenticated" : "unauthenticated";
  } catch {
    return "verification-failed";
  }
}

function hasPreviewHandOffCookies(request: NextRequest): boolean {
  return (
    request.cookies.get(LIVE_PREVIEW_COOKIE)?.value === "1" &&
    request.cookies.has(DRAFT_MODE_BYPASS_COOKIE)
  );
}

function hasAnyPreviewCookie(request: NextRequest): boolean {
  return (
    request.cookies.get(LIVE_PREVIEW_COOKIE)?.value === "1" ||
    request.cookies.has(DRAFT_MODE_BYPASS_COOKIE)
  );
}

function redirectToDraftModeRoute(request: NextRequest) {
  const draftModeUrl = new URL("/api/vex/live-preview", request.url);
  draftModeUrl.searchParams.set("redirect", request.nextUrl.pathname + request.nextUrl.search);
  return NextResponse.redirect(draftModeUrl);
}

function redirectToDisableLivePreview(request: NextRequest) {
  const disableUrl = new URL("/api/vex/live-preview", request.url);
  disableUrl.searchParams.set("disable", "1");
  disableUrl.searchParams.set("redirect", request.nextUrl.pathname + request.nextUrl.search);
  return NextResponse.redirect(disableUrl);
}

function extractToken(cookieValue: string) {
  return cookieValue.includes(".") ? cookieValue.split(".")[0] : cookieValue;
}

function redirectToSignIn(request: NextRequest) {
  const signInUrl = new URL("/auth/sign-in", request.url);
  signInUrl.searchParams.set("redirectTo", request.nextUrl.pathname + request.nextUrl.search);

  const response = NextResponse.redirect(signInUrl);
  response.cookies.delete({ name: SESSION_COOKIES.https, path: "/", secure: true });
  response.cookies.delete({ name: SESSION_COOKIES.http, path: "/" });
  return response;
}

function redirectToUnauthorized(request: NextRequest) {
  return NextResponse.redirect(new URL("/unauthorized", request.url));
}

export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|favicon.ico|favicons|models/*|staging/*|auth/sign-in|auth/sign-up|admin).*)",
  ],
};
