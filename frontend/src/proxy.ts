import { NextResponse, type NextRequest } from "next/server";
import { readSession, SESSION_COOKIE } from "@/lib/auth/session";
import { DEFAULT_AFTER_LOGIN, safeRedirect } from "@/lib/utils/safe-redirect";

/** Pages for signed-out visitors: signed-in users go straight to the app */
const GUEST_PAGES = ["/", "/login", "/register"];
/** Pages that need a session */
const PRIVATE_SECTIONS = ["/reservations", "/account", "/admin"];
const ADMIN_SECTION = "/admin";

/**
 * Route guard. It only reads the token to choose a page (see readSession):
 * the (app) layout then loads the user from the API, which is the real check.
 */
export function proxy(request: NextRequest) {
  const { pathname, search, searchParams } = request.nextUrl;
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  const session = readSession(token);

  if (GUEST_PAGES.includes(pathname)) {
    // ?expired: the API refused the token, drop it and show the login form
    if (session && !(pathname === "/login" && searchParams.has("expired"))) {
      return redirectTo(request, safeRedirect(searchParams.get("next")));
    }

    return withoutSessionCookie(NextResponse.next(), token);
  }

  if (isInSection(pathname, PRIVATE_SECTIONS)) {
    if (!session) {
      const login = new URL("/login", request.url);
      login.searchParams.set("next", `${pathname}${search}`);

      return withoutSessionCookie(NextResponse.redirect(login), token);
    }
    if (isInSection(pathname, [ADMIN_SECTION]) && !session.roles.includes("ROLE_ADMIN")) {
      return redirectTo(request, DEFAULT_AFTER_LOGIN);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/", "/login", "/register", "/reservations/:path*", "/account/:path*", "/admin/:path*"],
};

function isInSection(pathname: string, sections: string[]): boolean {
  return sections.some((section) => pathname === section || pathname.startsWith(`${section}/`));
}

function redirectTo(request: NextRequest, path: string): NextResponse {
  return NextResponse.redirect(new URL(path, request.url));
}

/** Clears a cookie that holds an expired or unusable token */
function withoutSessionCookie(response: NextResponse, token: string | undefined): NextResponse {
  if (token) {
    response.cookies.delete(SESSION_COOKIE);
  }

  return response;
}
