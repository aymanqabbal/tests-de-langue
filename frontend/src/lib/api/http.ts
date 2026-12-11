import axios, { type InternalAxiosRequestConfig } from "axios";
import { toApiError } from "./errors";

/** Prefix of the Next.js route that forwards requests to the Symfony API */
export const BACKEND_PREFIX = "/backend";

/**
 * Axios instance used in the browser. It only talks to this Next.js app:
 * - /api/auth/*    login, registration and logout (they manage the session cookie)
 * - /api/backend/* the Symfony API, through a proxy that adds the token
 *
 * Failed requests are rejected with an ApiError.
 */
export const http = axios.create({
  baseURL: "/api",
  timeout: 15_000,
  headers: { Accept: "application/json" },
});

type SessionExpiredHandler = () => void;

let sessionExpiredHandler: SessionExpiredHandler | null = null;

/**
 * Registers what to do when the API refuses the session (expired or revoked
 * token, deleted user). Returns a function that unregisters it.
 */
export function onSessionExpired(handler: SessionExpiredHandler): () => void {
  sessionExpiredHandler = handler;

  return () => {
    if (sessionExpiredHandler === handler) {
      sessionExpiredHandler = null;
    }
  };
}

http.interceptors.response.use(undefined, (error: unknown) => {
  // Cancelled on purpose (newer request, unmounted component): nothing to report
  if (axios.isCancel(error)) {
    return Promise.reject(error);
  }

  const apiError = toApiError(error);
  // A 401 from the login route means wrong credentials, not an expired session
  if (apiError.status === 401 && axios.isAxiosError(error) && isBackendCall(error.config)) {
    sessionExpiredHandler?.();
  }

  return Promise.reject(apiError);
});

function isBackendCall(config: InternalAxiosRequestConfig | undefined): boolean {
  return config?.url?.startsWith(`${BACKEND_PREFIX}/`) ?? false;
}
