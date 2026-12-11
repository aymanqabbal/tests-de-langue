/** Unsigned JWT with the given claims: enough for code that only reads them */
export function fakeToken(claims: Record<string, unknown>): string {
  const encode = (value: object) =>
    btoa(JSON.stringify(value)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

  return `${encode({ typ: "JWT", alg: "HS256" })}.${encode(claims)}.signature`;
}

/** Claims of a token that expires in one hour */
export function validClaims(roles: string[] = ["ROLE_USER"]): Record<string, unknown> {
  const now = Math.floor(Date.now() / 1000);

  return { sub: "6b1b69c6352eff5dcd0f4a12", roles, iat: now, exp: now + 3600 };
}
