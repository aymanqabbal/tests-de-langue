import "server-only";
import axios from "axios";
import type { User } from "@/lib/api/types";
import { serverEnv } from "./env";

/**
 * Axios instance for the server-side calls to the Symfony API. It resolves
 * whatever the HTTP status: the callers forward the API's answer, errors
 * included. It only rejects when the API can't be reached.
 */
export const backend = axios.create({
  baseURL: serverEnv().backendUrl,
  timeout: 10_000,
  headers: { Accept: "application/json" },
  validateStatus: () => true,
  maxRedirects: 0,
  // The API is on the private network: ignore any HTTP(S)_PROXY variable
  proxy: false,
});

export function bearer(token: string): { Authorization: string } {
  return { Authorization: `Bearer ${token}` };
}

/** What the API answers to a successful POST /api/auth/login */
export type LoginResponse = {
  token: string;
  expiresIn: number;
  user: User;
};
