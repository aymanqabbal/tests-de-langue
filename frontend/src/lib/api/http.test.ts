import axios from "axios";
import MockAdapter from "axios-mock-adapter";
import { ApiError } from "./errors";
import { http, onSessionExpired } from "./http";

const httpMock = new MockAdapter(http);

afterEach(() => {
  httpMock.reset();
});

async function failure(request: Promise<unknown>): Promise<unknown> {
  try {
    await request;
  } catch (error) {
    return error;
  }
  throw new Error("The request should have failed.");
}

describe("http client", () => {
  it("turns a problem+json answer into an ApiError", async () => {
    httpMock.onPost("/auth/register").reply(422, {
      status: 422,
      code: "validation_failed",
      detail: "The data is invalid.",
      violations: [{ propertyPath: "email", message: "This value is not a valid email address." }],
    });

    const error = await failure(http.post("/auth/register", {}));

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({
      status: 422,
      code: "validation_failed",
      message: "The data is invalid.",
      violations: [{ propertyPath: "email", message: "This value is not a valid email address." }],
    });
  });

  it("gives a code to answers that aren't problems", async () => {
    httpMock.onGet("/backend/sessions").reply(500, "<html>Oops</html>");

    expect(await failure(http.get("/backend/sessions"))).toMatchObject({ status: 500, code: "http_error" });
  });

  it("reports network errors and timeouts", async () => {
    httpMock.onGet("/backend/sessions").networkErrorOnce().onGet("/backend/sessions").timeoutOnce();

    expect(await failure(http.get("/backend/sessions"))).toMatchObject({ status: 0, code: "network_error" });
    expect(await failure(http.get("/backend/sessions"))).toMatchObject({ status: 0, code: "timeout" });
  });

  it("leaves cancelled requests as cancellations", async () => {
    httpMock.onGet("/backend/sessions").reply(200, []);
    const controller = new AbortController();
    controller.abort();

    const error = await failure(http.get("/backend/sessions", { signal: controller.signal }));

    expect(axios.isCancel(error)).toBe(true);
  });

  describe("session expiry", () => {
    const handler = jest.fn();
    let unregister: () => void;

    beforeEach(() => {
      unregister = onSessionExpired(handler);
    });

    afterEach(() => {
      unregister();
    });

    it("calls the handler when the API refuses the session", async () => {
      httpMock.onGet("/backend/me").reply(401, { code: "token_expired" });

      await failure(http.get("/backend/me"));

      expect(handler).toHaveBeenCalledTimes(1);
    });

    it("ignores the 401 of a failed login", async () => {
      httpMock.onPost("/auth/login").reply(401, { code: "invalid_credentials" });

      await failure(http.post("/auth/login", {}));

      expect(handler).not.toHaveBeenCalled();
    });

    it("stops calling an unregistered handler", async () => {
      httpMock.onGet("/backend/me").reply(401, { code: "token_expired" });
      unregister();

      await failure(http.get("/backend/me"));

      expect(handler).not.toHaveBeenCalled();
    });
  });
});
