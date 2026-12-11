"use client";

import { useId } from "react";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { DateField } from "@/components/ui/DateField";
import { Label } from "@/components/ui/label";
import { SelectField } from "@/components/ui/SelectField";
import { cn } from "@/lib/utils/cn";
import { isLanguage, LANGUAGE_OPTIONS } from "./languages";
import type { SessionFilters } from "./filters";

type Filters = Omit<SessionFilters, "page">;

type SessionFiltersFormProps = {
  filters: Filters;
  onChange: (filters: Filters) => void;
  /** The "free seats only" checkbox, which only matters to people booking */
  showAvailable?: boolean;
};

/**
 * Filters applied as soon as they change: no submit button. The columns
 * follow the room the form has (container queries), not the screen width.
 */
export function SessionFiltersForm({ filters, onChange, showAvailable = true }: SessionFiltersFormProps) {
  const availableId = useId();
  const update = (changes: Partial<Filters>) => onChange({ ...filters, ...changes });

  return (
    <Card asChild className="@container block p-4">
      <form
        role="search"
        aria-label="Filtrer les sessions"
        onSubmit={(event) => event.preventDefault()}
      >
        <div className={cn("grid grid-cols-2 items-end gap-3 @lg:grid-cols-3", showAvailable && "@4xl:grid-cols-4")}>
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

          <DateField
            label="Du"
            clearable
            value={filters.from ?? ""}
            max={filters.to}
            onChange={(value) => {
              const from = value || undefined;
              // A start after the end empties the end rather than showing nothing
              update({ from, to: from && filters.to && filters.to < from ? undefined : filters.to });
            }}
          />

          <DateField
            label="Au"
            clearable
            value={filters.to ?? ""}
            min={filters.from}
            onChange={(value) => {
              const to = value || undefined;
              update({ to, from: to && filters.from && filters.from > to ? undefined : filters.from });
            }}
          />

          {showAvailable ? (
            <div className="col-span-2 flex h-10 items-center gap-2 @lg:col-span-3 @4xl:col-span-1">
              <Checkbox
                id={availableId}
                checked={filters.available}
                onCheckedChange={(checked) => update({ available: checked === true })}
              />
              <Label htmlFor={availableId} className="leading-snug font-normal text-zinc-800">
                Places disponibles uniquement
              </Label>
            </div>
          ) : null}
        </div>
      </form>
    </Card>
  );
}
