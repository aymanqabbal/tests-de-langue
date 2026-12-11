import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE } from "@/lib/auth/session";
import { backend, bearer } from "@/lib/server/backend";
import { isCrossSiteRequest } from "@/lib/server/csrf";
import { problem } from "@/lib/server/responses";
import { clearSessionCookie } from "@/lib/server/session-cookie";

/**
 * Signs the user out: the API revokes the token, and the cookie is cleared
 * whatever the API answers.
 */
export async function POST(request: NextRequest) {
  if (isCrossSiteRequest(request)) {
    return problem(403, "cross_site_request", "Cross-site requests are not allowed.");
  }

  const token = request.cookies.get(SESSION_COOKIE)?.value;
  if (token) {
    // If the API can't be reached, the token still expires on its own
    await backend.post("/api/auth/logout", null, { headers: bearer(token) }).catch(() => null);
  }

  const response = new NextResponse(null, { status: 204 });
  clearSessionCookie(response);

  return response;
}
