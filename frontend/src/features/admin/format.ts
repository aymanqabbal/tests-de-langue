import { formatLocalDate } from "@/features/sessions/format";
import { languageLabel } from "@/features/sessions/languages";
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

/** "Vendredi 15 janvier 2027 à 09:30", local to the test centre */
export function sessionMoment(session: Pick<TestSession, "date" | "time">): string {
  return `${formatLocalDate(session.date)} à ${session.time}`;
}

/** "la session d’allemand du vendredi 15 janvier 2027 à 09:30", to tell the buttons of a list apart */
export function sessionName(session: Pick<TestSession, "language" | "date" | "time">): string {
  const language = languageLabel(session.language).toLowerCase();
  const moment = sessionMoment(session);

  return `la session ${/^[aeiouéh]/.test(language) ? "d’" : "de "}${language} du ${moment.charAt(0).toLowerCase()}${moment.slice(1)}`;
}
