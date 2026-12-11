import { LANGUAGE_CODES, type Language } from "@/lib/api/types";

const LABELS: Record<Language, string> = {
  en: "Anglais",
  fr: "Français",
  de: "Allemand",
  es: "Espagnol",
  it: "Italien",
  pt: "Portugais",
  nl: "Néerlandais",
  ar: "Arabe",
};

export function isLanguage(value: unknown): value is Language {
  return LANGUAGE_CODES.some((code) => code === value);
}

/** French name of a language, or its code if the API sends one we don't know yet */
export function languageLabel(code: string): string {
  return isLanguage(code) ? LABELS[code] : code.toUpperCase();
}

/** For the filters, in alphabetical order */
export const LANGUAGE_OPTIONS = LANGUAGE_CODES.map((code) => ({ value: code, label: LABELS[code] })).sort((a, b) =>
  a.label.localeCompare(b.label, "fr"),
);
