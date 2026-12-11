import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import type { User } from "@/lib/api/types";
import { backend, forwardedFor, type LoginResponse } from "@/lib/server/backend";
import { isCrossSiteRequest } from "@/lib/server/csrf";
import { backendUnavailable, forwardJson, problem, readJson, validationProblem } from "@/lib/server/responses";
import { setSessionCookie } from "@/lib/server/session-cookie";

// Only the shape is checked here: the API validates the values
const registrationSchema = z.object({
  name: z.string(),
  email: z.string(),
  password: z.string(),
});

/** Creates the account, then signs the new user in */
export async function POST(request: NextRequest) {
  if (isCrossSiteRequest(request)) {
    return problem(403, "cross_site_request", "Cross-site requests are not allowed.");
  }

  const body = await readJson(request);
  if (body === undefined) {
    return problem(400, "bad_request", "The request body must be valid JSON.");
  }
  const registration = registrationSchema.safeParse(body);
  if (!registration.success) {
    return validationProblem(registration.error);
  }

  let created;
  try {
    created = await backend.post<User>("/api/auth/register", registration.data);
  } catch (error) {
    return backendUnavailable(error);
  }
  if (created.status !== 201) {
    return forwardJson(created);
  }

  const { email, password } = registration.data;
  const login = await backend
    .post<LoginResponse>("/api/auth/login", { email, password }, { headers: forwardedFor(request) })
    .catch(() => null);

  // The account exists anyway: the user can still sign in from the login page
  if (login?.status !== 200) {
    return NextResponse.json({ user: created.data, authenticated: false }, { status: 201 });
  }

  const result = NextResponse.json({ user: login.data.user, authenticated: true }, { status: 201 });
  setSessionCookie(result, login.data.token, login.data.expiresIn);

  return result;
}
