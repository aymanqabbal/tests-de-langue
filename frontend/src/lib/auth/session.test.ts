/** @jest-environment node */
import { fakeToken, validClaims } from "@/test/tokens";
import { readSession } from "./session";

describe("readSession", () => {
  it("reads the user id, roles and expiry of the token", () => {
    const claims = validClaims(["ROLE_ADMIN", "ROLE_USER"]);

    expect(readSession(fakeToken(claims))).toEqual({
      userId: claims.sub,
      roles: ["ROLE_ADMIN", "ROLE_USER"],
      expiresAt: (claims.exp as number) * 1000,
    });
  });

  it("returns null for an expired token", () => {
    const now = Math.floor(Date.now() / 1000);

    expect(readSession(fakeToken({ sub: "id", roles: [], exp: now - 1 }))).toBeNull();
  });

  it.each([
    ["no token", undefined],
    ["an empty token", ""],
    ["two parts", "header.payload"],
    ["a payload that isn't base64", "header.%%%.signature"],
    ["a payload that isn't JSON", `header.${btoa("not json")}.signature`],
    ["a payload without roles", fakeToken({ sub: "id", exp: 4102444800 })],
    ["roles that aren't strings", fakeToken({ sub: "id", roles: [1], exp: 4102444800 })],
    ["an expiry that isn't a number", fakeToken({ sub: "id", roles: [], exp: "tomorrow" })],
  ])("returns null for %s", (_, token) => {
    expect(readSession(token)).toBeNull();
  });
});
