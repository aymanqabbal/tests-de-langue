/** @jest-environment node */
import { AxiosHeaders } from "axios";
import MockAdapter from "axios-mock-adapter";
import { SESSION_COOKIE } from "@/lib/auth/session";
import { appRequest } from "@/test/requests";
import { backend } from "./backend";
import { apiPath, proxyToBackend } from "./backend-proxy";

const backendMock = new MockAdapter(backend);
const session = `${SESSION_COOKIE}=the.jwt.token`;
const json = (value: unknown) => Buffer.from(JSON.stringify(value));

afterEach(() => {
  backendMock.reset();
  jest.restoreAllMocks();
});

describe("apiPath", () => {
  it("maps the segments under /api", () => {
    expect(apiPath(["sessions", "6b1b69c6352eff5dcd0f4a12"])).toBe("/api/sessions/6b1b69c6352eff5dcd0f4a12");
    expect(apiPath(["me"])).toBe("/api/me");
  });

  it("encodes the segments again", () => {
    expect(apiPath(["sessions", "a b?c=d"])).toBe("/api/sessions/a%20b%3Fc%3Dd");
  });

  it.each([[[]], [[".."]], [["me", "."]], [["..", "health"]], [["a/b"]], [["a\\b"]], [[""]], [["auth", "login"]]])(
    "refuses %j",
    (segments) => {
      expect(apiPath(segments)).toBeNull();
    },
  );
});

describe("proxyToBackend", () => {
  it("forwards the request with the session token", async () => {
    backendMock.onGet("/api/sessions?page=2").reply(200, json({ items: [] }), { "content-type": "application/json" });

    const response = await proxyToBackend(appRequest("/api/sessions?page=2", { cookie: `${session}; other=1` }), [
      "sessions",
    ]);

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ items: [] });
    expect(response.headers.get("content-type")).toBe("application/json");
    expect(response.headers.get("cache-control")).toBe("no-store");

    const sent = backendMock.history.get[0];
    expect(sent.headers?.Authorization).toBe("Bearer the.jwt.token");
    // The browser's cookies stay between the browser and this app
    expect(sent.headers?.cookie).toBeUndefined();
  });

  it("forwards the body of a write", async () => {
    backendMock.onPatch("/api/me").reply(200, json({ name: "Jane" }), { "content-type": "application/json" });

    await proxyToBackend(appRequest("/api/me", { method: "PATCH", body: { name: "Jane" }, cookie: session }), ["me"]);

    const sent = backendMock.history.patch[0];
    expect(JSON.parse(Buffer.from(sent.data).toString())).toEqual({ name: "Jane" });
    // Axios keeps the headers in an AxiosHeaders instance (case-insensitive lookups)
    expect(AxiosHeaders.from(sent.headers as AxiosHeaders).get("content-type")).toBe("application/json");
  });

  it("forwards empty answers", async () => {
    backendMock.onDelete("/api/reservations/1").reply(204);

    const response = await proxyToBackend(appRequest("/api/reservations/1", { method: "DELETE", cookie: session }), [
      "reservations",
      "1",
    ]);

    expect(response.status).toBe(204);
    expect(await response.text()).toBe("");
  });

  it("clears the cookie when the API refuses the token", async () => {
    backendMock
      .onGet("/api/me")
      .reply(401, json({ code: "token_expired" }), { "content-type": "application/problem+json" });

    const response = await proxyToBackend(appRequest("/api/me", { cookie: session }), ["me"]);

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ code: "token_expired" });
    expect(response.headers.get("set-cookie")).toMatch(new RegExp(`^${SESSION_COOKIE}=;`));
  });

  it("refuses writes sent from another site", async () => {
    const request = appRequest("/api/reservations", {
      method: "POST",
      body: { sessionId: "1" },
      cookie: session,
      headers: { "sec-fetch-site": "cross-site" },
    });

    const response = await proxyToBackend(request, ["reservations"]);

    expect(response.status).toBe(403);
    expect(backendMock.history.post).toHaveLength(0);
  });

  it("refuses paths outside of the API", async () => {
    const response = await proxyToBackend(appRequest("/api/..", { cookie: session }), [".."]);

    expect(response.status).toBe(404);
    expect(backendMock.history.get).toHaveLength(0);
  });

  it("never reaches the API's own login routes", async () => {
    const request = appRequest("/api/auth/token", { method: "POST", body: {}, cookie: session });

    const response = await proxyToBackend(request, ["auth", "token"]);

    expect(response.status).toBe(404);
    expect(backendMock.history.post).toHaveLength(0);
  });

  it("answers 502 when the API is down", async () => {
    jest.spyOn(console, "error").mockImplementation(() => {});
    backendMock.onGet("/api/me").networkError();

    const response = await proxyToBackend(appRequest("/api/me", { cookie: session }), ["me"]);

    expect(response.status).toBe(502);
    expect(response.headers.get("content-type")).toBe("application/problem+json");
  });
});
