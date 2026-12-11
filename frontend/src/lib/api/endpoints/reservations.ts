import { http } from "../http";
import type { Reservation } from "../types";

/** All of the user's reservations, the earliest session first */
export async function listMyReservations(signal?: AbortSignal): Promise<Reservation[]> {
  const { data } = await http.get<{ items: Reservation[] }>("/me/reservations", { signal });

  return data.items;
}

export async function createReservation(sessionId: string): Promise<Reservation> {
  const { data } = await http.post<Reservation>("/reservations", { sessionId });

  return data;
}

export async function cancelReservation(id: string): Promise<void> {
  await http.delete(`/reservations/${encodeURIComponent(id)}`);
}
