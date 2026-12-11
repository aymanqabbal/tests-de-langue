import "server-only";
import { cookies } from "next/headers";
import { cache } from "react";
import { SESSION_COOKIE } from "@/lib/auth/session";
import type { User } from "@/lib/api/types";
import { backend, bearer } from "./backend";

/**
 * The signed-in user, as the API sees it (so with the current roles). null
 * when there is no session or the API refuses the token (expired, revoked,
 * deleted user). Called once per request, whatever the number of callers.
 */
export const getCurrentUser = cache(async (): Promise<User | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) {
    return null;
  }

  const response = await backend.get<User>("/api/me", { headers: bearer(token) });
  if (response.status === 401) {
    return null;
  }
  if (response.status !== 200) {
    throw new Error(`GET /api/me answered with HTTP ${response.status}`);
  }

  return response.data;
});
