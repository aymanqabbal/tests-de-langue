/** @jest-environment node */
import { NextRequest } from "next/server";
import { SESSION_COOKIE } from "@/lib/auth/session";
import { fakeToken, validClaims } from "@/test/tokens";
import { proxy } from "./proxy";

const USER_TOKEN = fakeToken(validClaims(["ROLE_USER"]));
const ADMIN_TOKEN = fakeToken(validClaims(["ROLE_ADMIN", "ROLE_USER"]));
const EXPIRED_TOKEN = fakeToken({ sub: "id", roles: ["ROLE_USER"], exp: 946684800 });

function visit(path: string, token?: string) {
  const headers: Record<string, string> = token ? { cookie: `${SESSION_COOKIE}=${token}` } : {};

  return proxy(new NextRequest(`http://localhost:3000${path}`, { headers }));
}

function redirectedTo(response: Response): string | null {
  const location = response.headers.get("location");

  return location ? location.replace("http://localhost:3000", "") : null;
}

function clearsSessionCookie(response: Response): boolean {
  return response.headers.get("set-cookie")?.startsWith(`${SESSION_COOKIE}=;`) ?? false;
}

describe("route guard", () => {
  describe("private pages", () => {
    it("sends visitors without a session to the login page, then back", () => {
      const response = visit("/reservations?page=2");

      expect(response.status).toBe(307);
      expect(redirectedTo(response)).toBe("/login?next=%2Freservations%3Fpage%3D2");
    });

    it("drops an expired token on the way to the login page", () => {
      const response = visit("/reservations", EXPIRED_TOKEN);

      expect(redirectedTo(response)).toBe("/login?next=%2Freservations");
      expect(clearsSessionCookie(response)).toBe(true);
    });

    it("lets signed-in users through", () => {
      expect(redirectedTo(visit("/reservations", USER_TOKEN))).toBeNull();
      expect(redirectedTo(visit("/account", USER_TOKEN))).toBeNull();
    });
  });

  describe("admin pages", () => {
    it("are only for admins", () => {
      expect(redirectedTo(visit("/admin", USER_TOKEN))).toBe("/reservations");
      expect(redirectedTo(visit("/admin/sessions", USER_TOKEN))).toBe("/reservations");
      expect(redirectedTo(visit("/admin", ADMIN_TOKEN))).toBeNull();
    });

    it("send visitors without a session to the login page", () => {
      expect(redirectedTo(visit("/admin"))).toBe("/login?next=%2Fadmin");
    });
  });

  describe("guest pages", () => {
    it("are open to visitors without a session", () => {
      for (const path of ["/", "/login", "/register"]) {
        expect(redirectedTo(visit(path))).toBeNull();
      }
    });

    it("send signed-in users to the app", () => {
      expect(redirectedTo(visit("/", USER_TOKEN))).toBe("/reservations");
      expect(redirectedTo(visit("/register", USER_TOKEN))).toBe("/reservations");
      expect(redirectedTo(visit("/login?next=%2Fadmin", ADMIN_TOKEN))).toBe("/admin");
    });

    it("never redirect to another site", () => {
      expect(redirectedTo(visit("/login?next=https%3A%2F%2Fevil.example", USER_TOKEN))).toBe("/reservations");
    });

    it("show the login form and drop the token the API refused", () => {
      const response = visit("/login?expired=1", USER_TOKEN);

      expect(redirectedTo(response)).toBeNull();
      expect(clearsSessionCookie(response)).toBe(true);
    });

    it("drop an expired token", () => {
      expect(clearsSessionCookie(visit("/login", EXPIRED_TOKEN))).toBe(true);
    });
  });
});
