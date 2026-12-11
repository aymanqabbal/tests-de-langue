import { NextRequest } from "next/server";

type RequestOptions = {
  method?: string;
  body?: unknown;
  headers?: Record<string, string>;
  cookie?: string;
};

/** Request as the browser sends it to a route handler of this app */
export function appRequest(path: string, { method = "GET", body, headers = {}, cookie }: RequestOptions = {}) {
  const allHeaders: Record<string, string> = { host: "localhost:3000", ...headers };
  if (body !== undefined) {
    allHeaders["content-type"] ??= "application/json";
  }
  if (cookie) {
    allHeaders.cookie = cookie;
  }

  return new NextRequest(`http://localhost:3000${path}`, {
    method,
    headers: allHeaders,
    body: body === undefined ? undefined : typeof body === "string" ? body : JSON.stringify(body),
  });
}
