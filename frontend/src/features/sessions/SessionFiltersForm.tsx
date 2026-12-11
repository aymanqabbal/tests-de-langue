"use client";

import { SelectField } from "@/components/ui/SelectField";
import { TextField } from "@/components/ui/TextField";
import { isLanguage, LANGUAGE_OPTIONS } from "./languages";
import type { SessionFilters } from "./filters";

type Filters = Omit<SessionFilters, "page">;

type SessionFiltersFormProps = {
  filters: Filters;
  onChange: (filters: Filters) => void;
};

/**
 * Filters applied as soon as they change: no submit button. The columns
 * follow the room the form has (container queries), not the screen width.
 */
export function SessionFiltersForm({ filters, onChange }: SessionFiltersFormProps) {
  const update = (changes: Partial<Filters>) => onChange({ ...filters, ...changes });

  return (
    <form
      role="search"
      aria-label="Filtrer les sessions"
      onSubmit={(event) => event.preventDefault()}
      className="@container rounded-xl border border-zinc-200 bg-white p-4 shadow-xs"
    >
      <div className="grid grid-cols-2 items-end gap-3 @lg:grid-cols-3 @4xl:grid-cols-4">
        <SelectField
          label="Langue"
          className="col-span-2 @lg:col-span-1"
          value={filters.language ?? ""}
          onChange={(event) => update({ language: isLanguage(event.target.value) ? event.target.value : undefined })}
        >
          <option value="">Toutes les langues</option>
          {LANGUAGE_OPTIONS.map(({ value, label }) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </SelectField>

        <TextField
          label="Du"
          type="date"
          value={filters.from ?? ""}
          max={filters.to}
          onChange={(event) => {
            const from = event.target.value || undefined;
            // A start after the end empties the end rather than showing nothing
            update({ from, to: from && filters.to && filters.to < from ? undefined : filters.to });
          }}
        />

        <TextField
          label="Au"
          type="date"
          value={filters.to ?? ""}
          min={filters.from}
          onChange={(event) => {
            const to = event.target.value || undefined;
            update({ to, from: to && filters.from && filters.from > to ? undefined : filters.from });
          }}
        />

        <label className="col-span-2 flex h-10 items-center gap-2 text-sm text-zinc-800 @lg:col-span-3 @4xl:col-span-1">
          <input
            type="checkbox"
            checked={filters.available}
            onChange={(event) => update({ available: event.target.checked })}
            className="size-4 shrink-0 accent-blue-700"
          />
          Places disponibles uniquement
        </label>
      </div>
    </form>
  );
}
