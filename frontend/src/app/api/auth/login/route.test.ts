/** @jest-environment node */
import MockAdapter from "axios-mock-adapter";
import { SESSION_COOKIE } from "@/lib/auth/session";
import { backend } from "@/lib/server/backend";
import { appRequest } from "@/test/requests";
import { POST } from "./route";

const backendMock = new MockAdapter(backend);
const user = { id: "6b1b69c6352eff5dcd0f4a12", name: "Jane Doe", email: "jane@example.com", roles: ["ROLE_USER"] };
const credentials = { email: "jane@example.com", password: "password123" };

afterEach(() => {
  backendMock.reset();
  jest.restoreAllMocks();
});

describe("POST /api/auth/login", () => {
  it("keeps the token in an httpOnly cookie and only returns the user", async () => {
    backendMock.onPost("/api/auth/login", credentials).reply(200, { token: "the.jwt.token", expiresIn: 3600, user });

    const response = await POST(appRequest("/api/auth/login", { method: "POST", body: credentials }));

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ user });

    const cookie = response.headers.get("set-cookie") ?? "";
    expect(cookie).toContain(`${SESSION_COOKIE}=the.jwt.token`);
    expect(cookie).toContain("HttpOnly");
    expect(cookie).toContain("SameSite=lax");
    expect(cookie).toContain("Max-Age=3600");
    expect(cookie).toContain("Path=/");
  });

  it("forwards the API's refusal without setting a cookie", async () => {
    backendMock
      .onPost("/api/auth/login")
      .reply(
        401,
        { status: 401, code: "invalid_credentials", detail: "Invalid email or password." },
        { "content-type": "application/problem+json" },
      );

    const response = await POST(appRequest("/api/auth/login", { method: "POST", body: credentials }));

    expect(response.status).toBe(401);
    expect(response.headers.get("content-type")).toBe("application/problem+json");
    expect(await response.json()).toMatchObject({ code: "invalid_credentials" });
    expect(response.headers.get("set-cookie")).toBeNull();
  });

  it("forwards the throttling delay", async () => {
    backendMock
      .onPost("/api/auth/login")
      .reply(429, { status: 429, code: "too_many_attempts" }, { "retry-after": "60" });

    const response = await POST(appRequest("/api/auth/login", { method: "POST", body: credentials }));

    expect(response.status).toBe(429);
    expect(response.headers.get("retry-after")).toBe("60");
  });

  it("tells the API the client's IP, which the throttling counts on", async () => {
    backendMock.onPost("/api/auth/login").reply(401, {});
    // Node.js writes IPv4 clients as IPv4-mapped IPv6 addresses
    const headers = { "x-forwarded-for": "::ffff:203.0.113.7" };

    await POST(appRequest("/api/auth/login", { method: "POST", body: credentials, headers }));

    expect(backendMock.history.post[0].headers?.["X-Forwarded-For"]).toBe("203.0.113.7");
  });

  it("refuses requests sent from another site", async () => {
    const request = appRequest("/api/auth/login", {
      method: "POST",
      body: credentials,
      headers: { "sec-fetch-site": "cross-site" },
    });

    const response = await POST(request);

    expect(response.status).toBe(403);
    expect(backendMock.history.post).toHaveLength(0);
  });

  it("refuses credentials that aren't strings", async () => {
    const request = appRequest("/api/auth/login", {
      method: "POST",
      body: { email: { $ne: null }, password: "password123" },
    });

    const response = await POST(request);

    expect(response.status).toBe(422);
    expect(await response.json()).toMatchObject({ code: "validation_failed", violations: [{ propertyPath: "email" }] });
    expect(backendMock.history.post).toHaveLength(0);
  });

  it("refuses a body that isn't JSON", async () => {
    const response = await POST(appRequest("/api/auth/login", { method: "POST", body: '{"email":' }));

    expect(response.status).toBe(400);
  });

  it("answers 502 when the API is down and 504 when it is too slow", async () => {
    jest.spyOn(console, "error").mockImplementation(() => {});
    backendMock.onPost("/api/auth/login").networkErrorOnce().onPost("/api/auth/login").timeoutOnce();

    const down = await POST(appRequest("/api/auth/login", { method: "POST", body: credentials }));
    const slow = await POST(appRequest("/api/auth/login", { method: "POST", body: credentials }));

    expect(down.status).toBe(502);
    expect(await down.json()).toMatchObject({ code: "backend_unavailable" });
    expect(slow.status).toBe(504);
    expect(await slow.json()).toMatchObject({ code: "backend_timeout" });
  });
});
