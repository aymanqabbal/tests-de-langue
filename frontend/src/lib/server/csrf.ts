import "server-only";
import type { NextRequest } from "next/server";

/**
 * CSRF defence in depth for the routes that change state (the session cookie
 * is already SameSite=Lax): true when a browser sent the request from another
 * site. Requests without these headers (curl, server to server) don't come
 * from a web page, so there is no CSRF risk and they are let through.
 */
export function isCrossSiteRequest(request: NextRequest): boolean {
  // Set by every current browser, and can't be forged by a page
  const fetchSite = request.headers.get("sec-fetch-site");
  if (fetchSite) {
    return fetchSite !== "same-origin" && fetchSite !== "none";
  }

  const origin = request.headers.get("origin");
  if (!origin) {
    return false;
  }

  try {
    return new URL(origin).host !== request.headers.get("host");
  } catch {
    return true;
  }
}
