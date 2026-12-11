import "server-only";
import { z } from "zod";

const schema = z.object({
  // Where this server reaches the Symfony API (never exposed to the browser)
  BACKEND_URL: z.url({ protocol: /^https?$/ }).default("http://localhost:8000"),
  // Send the session cookie over HTTPS only (defaults to true in production)
  COOKIE_SECURE: z.stringbool().optional(),
});

export type ServerEnv = {
  backendUrl: string;
  cookieSecure: boolean;
};

let env: ServerEnv | undefined;

/** Server configuration, validated on first use */
export function serverEnv(): ServerEnv {
  if (!env) {
    const parsed = schema.safeParse(process.env);
    if (!parsed.success) {
      throw new Error(`Invalid environment variables:\n${z.prettifyError(parsed.error)}`);
    }

    env = {
      backendUrl: parsed.data.BACKEND_URL.replace(/\/+$/, ""),
      cookieSecure: parsed.data.COOKIE_SECURE ?? process.env.NODE_ENV === "production",
    };
  }

  return env;
}
