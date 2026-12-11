import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { backend, forwardedFor, type LoginResponse } from "@/lib/server/backend";
import { isCrossSiteRequest } from "@/lib/server/csrf";
import { backendUnavailable, forwardJson, problem, readJson, validationProblem } from "@/lib/server/responses";
import { setSessionCookie } from "@/lib/server/session-cookie";

// Only the shape is checked here: the API validates the credentials
const credentialsSchema = z.object({
  email: z.string(),
  password: z.string(),
});

/**
 * Signs the user in: the API's token goes into the httpOnly session cookie,
 * the browser only gets the user.
 */
export async function POST(request: NextRequest) {
  if (isCrossSiteRequest(request)) {
    return problem(403, "cross_site_request", "Cross-site requests are not allowed.");
  }

  const body = await readJson(request);
  if (body === undefined) {
    return problem(400, "bad_request", "The request body must be valid JSON.");
  }
  const credentials = credentialsSchema.safeParse(body);
  if (!credentials.success) {
    return validationProblem(credentials.error);
  }

  let response;
  try {
    response = await backend.post<LoginResponse>("/api/auth/login", credentials.data, {
      headers: forwardedFor(request),
    });
  } catch (error) {
    return backendUnavailable(error);
  }
  if (response.status !== 200) {
    return forwardJson(response);
  }

  const result = NextResponse.json({ user: response.data.user });
  setSessionCookie(result, response.data.token, response.data.expiresIn);

  return result;
}
