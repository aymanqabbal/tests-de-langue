import type { TestSession } from "@/lib/api/types";
import { languageLabel } from "./languages";

// The date is already local to the test centre: format it as is (in UTC)
const longDate = new Intl.DateTimeFormat("fr-FR", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

/** "2027-01-15" → "Vendredi 15 janvier 2027" */
export function formatLocalDate(date: string): string {
  const text = longDate.format(new Date(`${date}T00:00:00Z`));

  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** "2027-01-15" → "janv." */
export function shortMonth(date: string): string {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString("fr-FR", { month: "short", timeZone: "UTC" });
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

export function seatsLabel(session: Pick<TestSession, "seatsLeft" | "isFull">): string {
  if (session.isFull) {
    return "Complet";
  }

  return session.seatsLeft === 1 ? "1 place restante" : `${session.seatsLeft} places restantes`;
}

/** "Aucune session", "1 session", "12 sessions" */
export function sessionCountLabel(count: number): string {
  if (count === 0) {
    return "Aucune session";
  }

  return count === 1 ? "1 session" : `${count} sessions`;
}
