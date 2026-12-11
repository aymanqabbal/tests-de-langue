import type { TestSession } from "@/lib/api/types";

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
