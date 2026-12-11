/** @jest-environment node */
import MockAdapter from "axios-mock-adapter";
import { SESSION_COOKIE } from "@/lib/auth/session";
import { backend } from "@/lib/server/backend";
import { appRequest } from "@/test/requests";
import { POST } from "./route";

const backendMock = new MockAdapter(backend);
const registration = { name: "Jane Doe", email: "jane@example.com", password: "password123" };
const user = { id: "6b1b69c6352eff5dcd0f4a12", name: "Jane Doe", email: "jane@example.com", roles: ["ROLE_USER"] };

afterEach(() => {
  backendMock.reset();
});

describe("POST /api/auth/register", () => {
  it("creates the account and signs the user in", async () => {
    backendMock.onPost("/api/auth/register", registration).reply(201, user);
    backendMock
      .onPost("/api/auth/login", { email: "jane@example.com", password: "password123" })
      .reply(200, { token: "the.jwt.token", expiresIn: 3600, user });

    const response = await POST(appRequest("/api/auth/register", { method: "POST", body: registration }));

    expect(response.status).toBe(201);
    expect(await response.json()).toEqual({ user, authenticated: true });
    expect(response.headers.get("set-cookie")).toContain(`${SESSION_COOKIE}=the.jwt.token`);
  });

  it("still reports the account when the sign-in fails", async () => {
    backendMock.onPost("/api/auth/register").reply(201, user);
    backendMock.onPost("/api/auth/login").reply(429, { code: "too_many_attempts" });

    const response = await POST(appRequest("/api/auth/register", { method: "POST", body: registration }));

    expect(response.status).toBe(201);
    expect(await response.json()).toEqual({ user, authenticated: false });
    expect(response.headers.get("set-cookie")).toBeNull();
  });

  it("forwards the API's refusal", async () => {
    backendMock.onPost("/api/auth/register").reply(409, { status: 409, code: "email_already_used" });

    const response = await POST(appRequest("/api/auth/register", { method: "POST", body: registration }));

    expect(response.status).toBe(409);
    expect(await response.json()).toMatchObject({ code: "email_already_used" });
    expect(backendMock.history.post).toHaveLength(1);
  });

  it("only sends the expected fields to the API", async () => {
    backendMock.onPost("/api/auth/register").reply(201, user);
    backendMock.onPost("/api/auth/login").reply(200, { token: "the.jwt.token", expiresIn: 3600, user });

    await POST(appRequest("/api/auth/register", { method: "POST", body: { ...registration, roles: ["ROLE_ADMIN"] } }));

    expect(JSON.parse(backendMock.history.post[0].data)).toEqual(registration);
  });

  it("refuses requests sent from another site", async () => {
    const request = appRequest("/api/auth/register", {
      method: "POST",
      body: registration,
      headers: { origin: "https://evil.example" },
    });

    expect((await POST(request)).status).toBe(403);
    expect(backendMock.history.post).toHaveLength(0);
  });
});
