/** @jest-environment node */
import MockAdapter from "axios-mock-adapter";
import { SESSION_COOKIE } from "@/lib/auth/session";
import { backend } from "@/lib/server/backend";
import { appRequest } from "@/test/requests";
import { POST } from "./route";

const backendMock = new MockAdapter(backend);

afterEach(() => {
  backendMock.reset();
});

describe("POST /api/auth/logout", () => {
  it("revokes the token and clears the cookie", async () => {
    backendMock.onPost("/api/auth/logout").reply(204);

    const response = await POST(
      appRequest("/api/auth/logout", { method: "POST", cookie: `${SESSION_COOKIE}=the.jwt.token` }),
    );

    expect(response.status).toBe(204);
    expect(backendMock.history.post[0].headers?.Authorization).toBe("Bearer the.jwt.token");
    expect(response.headers.get("set-cookie")).toMatch(new RegExp(`^${SESSION_COOKIE}=;.*Max-Age=0`));
  });

  it("clears the cookie even when the API is down", async () => {
    backendMock.onPost("/api/auth/logout").networkError();

    const response = await POST(
      appRequest("/api/auth/logout", { method: "POST", cookie: `${SESSION_COOKIE}=the.jwt.token` }),
    );

    expect(response.status).toBe(204);
    expect(response.headers.get("set-cookie")).toMatch(new RegExp(`^${SESSION_COOKIE}=;`));
  });

  it("doesn't call the API without a session", async () => {
    const response = await POST(appRequest("/api/auth/logout", { method: "POST" }));

    expect(response.status).toBe(204);
    expect(backendMock.history.post).toHaveLength(0);
  });

  it("refuses requests sent from another site", async () => {
    const request = appRequest("/api/auth/logout", {
      method: "POST",
      cookie: `${SESSION_COOKIE}=the.jwt.token`,
      headers: { "sec-fetch-site": "same-site" },
    });

    expect((await POST(request)).status).toBe(403);
  });
});
