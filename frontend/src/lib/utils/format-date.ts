// A fixed time zone, so the server and the browser render the same text
const longDate = new Intl.DateTimeFormat("fr-FR", { dateStyle: "long", timeZone: "Europe/Paris" });

/** "11 décembre 2026" */
export function formatLongDate(isoDate: string): string {
  return longDate.format(new Date(isoDate));
}
