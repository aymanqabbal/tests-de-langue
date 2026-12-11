import "server-only";
import axios, { type AxiosResponse } from "axios";
import { NextResponse } from "next/server";
import type { ZodError } from "zod";

const TITLES: Record<number, string> = {
  400: "Bad Request",
  403: "Forbidden",
  404: "Not Found",
  422: "Unprocessable Content",
  502: "Bad Gateway",
  504: "Gateway Timeout",
};

/** RFC 9457 problem response, the same shape as the Symfony API errors */
export function problem(
  status: number,
  code: string,
  detail: string,
  extra: Record<string, unknown> = {},
): NextResponse {
  return NextResponse.json(
    { type: "about:blank", title: TITLES[status] ?? "Error", status, code, detail, ...extra },
    { status, headers: { "Content-Type": "application/problem+json" } },
  );
}

export function validationProblem(error: ZodError): NextResponse {
  return problem(422, "validation_failed", "The request body is invalid.", {
    violations: error.issues.map((issue) => ({
      propertyPath: issue.path.join("."),
      message: issue.message,
    })),
  });
}

/** Answer for an API that is down (502) or too slow (504) */
export function backendUnavailable(error: unknown): NextResponse {
  if (!axios.isAxiosError(error)) {
    throw error;
  }
  if (error.code === "ECONNABORTED" || error.code === "ETIMEDOUT") {
    return problem(504, "backend_timeout", "The API did not answer in time.");
  }

  console.error(`API unreachable: ${error.message}`);

  return problem(502, "backend_unavailable", "The API is unreachable.");
}

/** Sends back a JSON answer of the API as is (status, body, useful headers) */
export function forwardJson(response: AxiosResponse): NextResponse {
  const headers = new Headers();
  for (const name of ["content-type", "retry-after"]) {
    const value = response.headers[name];
    if (typeof value === "string") {
      headers.set(name, value);
    }
  }

  return NextResponse.json(response.data, { status: response.status, headers });
}

/** Parses the JSON body of a request, undefined when it isn't valid JSON */
export async function readJson(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    return undefined;
  }
}
