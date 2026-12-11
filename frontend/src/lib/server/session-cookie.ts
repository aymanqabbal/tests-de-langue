import "server-only";
import type { NextResponse } from "next/server";
import { SESSION_COOKIE } from "@/lib/auth/session";
import { serverEnv } from "./env";

/**
 * The API token is kept in an httpOnly cookie: scripts in the page (an XSS
 * included) can't read it, and only the Next.js server sends it to the API.
 */
export function setSessionCookie(response: NextResponse, token: string, maxAgeSeconds: number): void {
  response.cookies.set({
    name: SESSION_COOKIE,
    value: token,
    httpOnly: true,
    secure: serverEnv().cookieSecure,
    sameSite: "lax",
    path: "/",
    maxAge: maxAgeSeconds,
  });
}

export function clearSessionCookie(response: NextResponse): void {
  response.cookies.set({
    name: SESSION_COOKIE,
    value: "",
    httpOnly: true,
    secure: serverEnv().cookieSecure,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}
