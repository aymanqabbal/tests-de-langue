import { http } from "../http";
import type { Language, Paginated, TestSession } from "../types";

export type SessionListParams = {
  page: number;
  limit: number;
  language?: Language;
  /** Local date, "YYYY-MM-DD" */
  from?: string;
  /** Local date, "YYYY-MM-DD" */
  to?: string;
  /** Only the sessions with a seat left */
  available?: boolean;
};

export async function getSession(id: string, signal?: AbortSignal): Promise<TestSession> {
  const { data } = await http.get<TestSession>(`/sessions/${encodeURIComponent(id)}`, { signal });

  return data;
}

/** Upcoming sessions, soonest first */
export async function listSessions(params: SessionListParams, signal?: AbortSignal): Promise<Paginated<TestSession>> {
  const { available, ...rest } = params;
  // Axios leaves out the undefined values
  const { data } = await http.get<Paginated<TestSession>>("/sessions", {
    params: { ...rest, available: available ? 1 : undefined },
    signal,
  });

  return data;
}
