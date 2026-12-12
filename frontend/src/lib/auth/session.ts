/** Name of the httpOnly cookie that holds the API token (JWT) */
export const SESSION_COOKIE = "auth_token";

export type Session = {
  userId: string;
  roles: string[];
  /** Expiry of the token, in milliseconds since the epoch */
  expiresAt: number;
};

/**
 * Reads the claims of the API token WITHOUT checking its signature: the
 * frontend has no key, and doesn't need one. The result is only used to pick
 * a page (guest pages, private pages). Every piece of data comes from the API,
 * which checks the signature, the expiry, the revoked tokens and the user's
 * current roles on each request.
 *
 * Returns null for a missing, malformed or expired token.
 */
export function readSession(token: string | undefined, now: number = Date.now()): Session | null {
  const parts = token?.split(".") ?? [];
  if (parts.length !== 3) {
    return null;
  }

  let claims: unknown;
  try {
    claims = JSON.parse(decodeBase64Url(parts[1]));
  } catch {
    return null;
  }
  if (typeof claims !== "object" || claims === null) {
    return null;
  }

  const { sub, roles, exp } = claims as Record<string, unknown>;
  if (
    typeof sub !== "string" ||
    typeof exp !== "number" ||
    !Array.isArray(roles) ||
    !roles.every((role) => typeof role === "string")
  ) {
    return null;
  }

  const expiresAt = exp * 1000;

  return expiresAt > now ? { userId: sub, roles, expiresAt } : null;
}

function decodeBase64Url(value: string): string {
  const base64 = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, "=");
  const bytes = Uint8Array.from(atob(padded), (char) => char.charCodeAt(0));

  return new TextDecoder().decode(bytes);
}
