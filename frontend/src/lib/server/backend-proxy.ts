import "server-only";
import type { AxiosResponse } from "axios";
import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE } from "@/lib/auth/session";
import { backend, bearer } from "./backend";
import { isCrossSiteRequest } from "./csrf";
import { backendUnavailable, problem } from "./responses";
import { clearSessionCookie } from "./session-cookie";

const FORWARDED_REQUEST_HEADERS = ["accept", "accept-language", "content-type"];
const FORWARDED_RESPONSE_HEADERS = ["content-type", "retry-after", "allow"];
const METHODS_WITHOUT_BODY = new Set(["GET", "HEAD"]);

/**
 * Forwards a browser request for /api/<path> to the same path of the Symfony
 * API, with the token of the session cookie as a Bearer token. The browser
 * never sees the token, and the API stays a plain token-based API.
 */
export async function proxyToBackend(request: NextRequest, segments: string[]): Promise<NextResponse> {
  const path = apiPath(segments);
  if (!path) {
    return problem(404, "not_found", "No API route matches this path.");
  }
  if (!METHODS_WITHOUT_BODY.has(request.method) && isCrossSiteRequest(request)) {
    return problem(403, "cross_site_request", "Cross-site requests are not allowed.");
  }

  const headers: Record<string, string> = {};
  for (const name of FORWARDED_REQUEST_HEADERS) {
    const value = request.headers.get(name);
    if (value) {
      headers[name] = value;
    }
  }

  const token = request.cookies.get(SESSION_COOKIE)?.value;
  if (token) {
    Object.assign(headers, bearer(token));
  }

  const body = METHODS_WITHOUT_BODY.has(request.method) ? null : Buffer.from(await request.arrayBuffer());

  let response: AxiosResponse<Buffer>;
  try {
    response = await backend.request<Buffer>({
      method: request.method,
      url: `${path}${request.nextUrl.search}`,
      headers,
      data: body?.length ? body : undefined,
      responseType: "arraybuffer",
    });
  } catch (error) {
    return backendUnavailable(error);
  }

  const result = new NextResponse(response.data?.length ? new Uint8Array(response.data) : null, {
    status: response.status,
    headers: { "Cache-Control": "no-store" },
  });
  for (const name of FORWARDED_RESPONSE_HEADERS) {
    const value = response.headers[name];
    if (typeof value === "string") {
      result.headers.set(name, value);
    }
  }

  // The API refused the token: drop the cookie so the guard sends the user to the login page
  if (response.status === 401 && token) {
    clearSessionCookie(result);
  }

  return result;
}

/**
 * "/api/<segments>" with every segment encoded again, or null when the path
 * must not be forwarded:
 * - a segment could change the path ("..", "a/b"...): only /api/* is reachable
 * - /api/auth/*: this app has its own login, register and logout routes, the
 *   API's ones (which return the token) are never reached through the proxy
 */
export function apiPath(segments: string[]): string | null {
  const unsafe = (segment: string) =>
    segment === "" || segment === "." || segment === ".." || segment.includes("/") || segment.includes("\\");

  if (segments.length === 0 || segments[0] === "auth" || segments.some(unsafe)) {
    return null;
  }

  return `/api/${segments.map(encodeURIComponent).join("/")}`;
}
