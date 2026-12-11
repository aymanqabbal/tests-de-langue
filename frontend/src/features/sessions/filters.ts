import type { Language } from "@/lib/api/types";
import { isLanguage } from "./languages";

/** What the session list shows, kept in the URL so it survives a reload and can be shared */
export type SessionFilters = {
  page: number;
  language?: Language;
  from?: string;
  to?: string;
  available: boolean;
};

// Same bound as the API
const MAX_PAGE = 100_000;

type SearchParamsLike = Pick<URLSearchParams, "get">;

/** Reads the filters from the URL, leaving out the values the API would refuse */
export function parseSessionFilters(searchParams: SearchParamsLike): SessionFilters {
  const page = Number(searchParams.get("page"));
  const language = searchParams.get("language");
  const from = validDate(searchParams.get("from"));
  let to = validDate(searchParams.get("to"));
  if (from && to && from > to) {
    to = undefined;
  }

  return {
    page: Number.isInteger(page) && page >= 1 && page <= MAX_PAGE ? page : 1,
    language: isLanguage(language) ? language : undefined,
    from,
    to,
    available: searchParams.get("available") === "1",
  };
}

/** "?page=2&language=fr", or "" when everything has its default value */
export function filtersToSearch(filters: SessionFilters): string {
  const params = new URLSearchParams();
  if (filters.page > 1) {
    params.set("page", String(filters.page));
  }
  if (filters.language) {
    params.set("language", filters.language);
  }
  if (filters.from) {
    params.set("from", filters.from);
  }
  if (filters.to) {
    params.set("to", filters.to);
  }
  if (filters.available) {
    params.set("available", "1");
  }
  const search = params.toString();

  return search ? `?${search}` : "";
}

export function hasActiveFilters(filters: SessionFilters): boolean {
  return Boolean(filters.language || filters.from || filters.to || filters.available);
}

/** "YYYY-MM-DD" of a day that exists, or undefined */
function validDate(value: string | null): string | undefined {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return undefined;
  }
  const date = new Date(`${value}T00:00:00Z`);

  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value) ? value : undefined;
}
