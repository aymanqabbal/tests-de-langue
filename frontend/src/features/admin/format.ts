import type { TestSession } from "@/lib/api/types";

export function reservedSeats(session: Pick<TestSession, "capacity" | "seatsLeft">): number {
  return session.capacity - session.seatsLeft;
}

/** "Aucune réservation", "1 réservation", "4 réservations" */
export function reservationCountLabel(count: number): string {
  if (count === 0) {
    return "Aucune réservation";
  }

  return count === 1 ? "1 réservation" : `${count} réservations`;
}
