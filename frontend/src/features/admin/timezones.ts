/** Time zones of the cities where test centres usually are, by region */
const REGIONS: { label: string; zones: [timezone: string, city: string][] }[] = [
  {
    label: "Europe",
    zones: [
      ["Europe/Amsterdam", "Amsterdam"],
      ["Europe/Athens", "Athènes"],
      ["Europe/Berlin", "Berlin"],
      ["Europe/Brussels", "Bruxelles"],
      ["Europe/Bucharest", "Bucarest"],
      ["Europe/Copenhagen", "Copenhague"],
      ["Europe/Dublin", "Dublin"],
      ["Europe/Helsinki", "Helsinki"],
      ["Europe/Istanbul", "Istanbul"],
      ["Europe/Kyiv", "Kyiv"],
      ["Europe/Lisbon", "Lisbonne"],
      ["Europe/London", "Londres"],
      ["Europe/Luxembourg", "Luxembourg"],
      ["Europe/Madrid", "Madrid"],
      ["Europe/Oslo", "Oslo"],
      ["Europe/Paris", "Paris"],
      ["Europe/Prague", "Prague"],
      ["Europe/Rome", "Rome"],
      ["Europe/Stockholm", "Stockholm"],
      ["Europe/Vienna", "Vienne"],
      ["Europe/Warsaw", "Varsovie"],
      ["Europe/Zurich", "Zurich"],
    ],
  },
  {
    label: "Afrique",
    zones: [
      ["Africa/Abidjan", "Abidjan"],
      ["Africa/Algiers", "Alger"],
      ["Africa/Casablanca", "Casablanca"],
      ["Africa/Dakar", "Dakar"],
      ["Africa/Johannesburg", "Johannesbourg"],
      ["Africa/Lagos", "Lagos"],
      ["Africa/Cairo", "Le Caire"],
      ["Africa/Nairobi", "Nairobi"],
      ["Africa/Tunis", "Tunis"],
    ],
  },
  {
    label: "Moyen-Orient",
    zones: [
      ["Asia/Amman", "Amman"],
      ["Asia/Beirut", "Beyrouth"],
      ["Asia/Qatar", "Doha"],
      ["Asia/Dubai", "Dubaï"],
      ["Asia/Jerusalem", "Jérusalem"],
      ["Asia/Kuwait", "Koweït"],
      ["Asia/Riyadh", "Riyad"],
    ],
  },
];

export const DEFAULT_TIMEZONE = "Europe/Paris";

export type TimezoneGroup = {
  label: string;
  options: { value: string; label: string }[];
};

/**
 * The options of the time zone field. A session saved with a zone that isn't
 * in the list (created through the API) keeps it as an extra option.
 */
export function timezoneGroups(current?: string): TimezoneGroup[] {
  const groups: TimezoneGroup[] = REGIONS.map(({ label, zones }) => ({
    label,
    options: zones.map(([value, city]) => ({ value, label: `${city} (${value})` })),
  }));

  const known = groups.some((group) => group.options.some((option) => option.value === current));
  if (current && !known) {
    groups.push({ label: "Autre", options: [{ value: current, label: current }] });
  }

  return groups;
}
