import { http } from "../http";
import type { Language, Paginated, SessionReservation, TestSession } from "../types";

/** Upcoming sessions soonest first, or past ones latest first */
export type SessionPeriod = "upcoming" | "past";

export type AdminSessionListParams = {
  page: number;
  limit: number;
  period: SessionPeriod;
  language?: Language;
  /** "YYYY-MM-DD", local to each session */
  from?: string;
  to?: string;
};

/** Every field of a session: `date` and `time` are local to `timezone` */
export type SessionInput = {
  language: Language;
  /** "YYYY-MM-DD" */
  date: string;
  /** "HH:MM" */
  time: string;
  /** IANA name, e.g. "Europe/Paris" */
  timezone: string;
  location: string;
  capacity: number;
};

export async function listAdminSessions(
  params: AdminSessionListParams,
  signal?: AbortSignal,
): Promise<Paginated<TestSession>> {
  const { data } = await http.get<Paginated<TestSession>>("/admin/sessions", { params, signal });

  return data;
}

/** Who booked the session, in booking order */
export async function listSessionReservations(id: string, signal?: AbortSignal): Promise<SessionReservation[]> {
  const { data } = await http.get<{ items: SessionReservation[] }>(
    `/admin/sessions/${encodeURIComponent(id)}/reservations`,
    { signal },
  );

  return data.items;
}

export async function createSession(input: SessionInput): Promise<TestSession> {
  const { data } = await http.post<TestSession>("/admin/sessions", input);

  return data;
}

export async function updateSession(id: string, input: SessionInput): Promise<TestSession> {
  const { data } = await http.put<TestSession>(`/admin/sessions/${encodeURIComponent(id)}`, input);

  return data;
}

export async function deleteSession(id: string): Promise<void> {
  await http.delete(`/admin/sessions/${encodeURIComponent(id)}`);
}
