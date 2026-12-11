"use client";

import { CalendarIcon } from "lucide-react";
import { useId, useState, type Ref } from "react";
import { fr } from "react-day-picker/locale";
import { cx } from "@/lib/utils/cx";
import { Button } from "./button";
import { Calendar } from "./calendar";
import { Label } from "./label";
import { Popover, PopoverContent, PopoverTrigger } from "./popover";

type DateFieldProps = {
  label: string;
  /** "2027-01-15", or "" while no day is picked */
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  ref?: Ref<HTMLButtonElement>;
  name?: string;
  disabled?: boolean;
  /** First and last days that can be picked, in the same format */
  min?: string;
  max?: string;
  placeholder?: string;
  /** Offers to empty the field */
  clearable?: boolean;
  error?: string;
  hint?: string;
  className?: string;
};

const DISPLAY = new Intl.DateTimeFormat("fr-FR", { dateStyle: "long" });

/** The shadcn date picker (Popover + Calendar), wired as a labelled form field */
export function DateField({
  label,
  value,
  onChange,
  onBlur,
  ref,
  name,
  disabled,
  min,
  max,
  placeholder = "Choisir une date",
  clearable = false,
  error,
  hint,
  className,
}: DateFieldProps) {
  const id = useId();
  const labelId = `${id}-label`;
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const describedBy = cx(hint && hintId, error && errorId) || undefined;
  const [open, setOpen] = useState(false);
  const selected = parseDay(value);
  const first = parseDay(min);
  const last = parseDay(max);

  const pick = (day: string) => {
    onChange(day);
    setOpen(false);
  };

  return (
    <div className={cx("space-y-1.5", className)}>
      <Label id={labelId} className="text-zinc-800">
        {label}
      </Label>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            ref={ref}
            id={id}
            name={name}
            disabled={disabled}
            variant="outline"
            // Read as "Date, 15 janvier 2027"
            aria-labelledby={`${labelId} ${id}`}
            aria-invalid={error ? true : undefined}
            aria-describedby={describedBy}
            onBlur={onBlur}
            className="h-10 w-full justify-between border-input px-3 font-normal"
          >
            <span className={cx("truncate", !selected && "text-muted-foreground")}>
              {selected ? DISPLAY.format(selected) : placeholder}
            </span>
            <CalendarIcon aria-hidden="true" className="text-muted-foreground" />
          </Button>
        </PopoverTrigger>
        <PopoverContent
          align="start"
          // Keeps a gap from the edges of the window when there is little room
          collisionPadding={16}
          aria-label={`${label} : choisir une date`}
          className="max-h-(--radix-popover-content-available-height) w-auto gap-0 overflow-y-auto p-0"
        >
          <Calendar
            mode="single"
            required={!clearable}
            locale={fr}
            captionLayout="dropdown"
            selected={selected}
            defaultMonth={selected ?? first}
            {...monthRange(selected)}
            disabled={[first && { before: first }, last && { after: last }].filter((rule) => rule !== undefined)}
            onSelect={(day: Date | undefined) => pick(day ? formatDay(day) : "")}
            autoFocus
          />
          {clearable && selected ? (
            <div className="border-t border-border p-2">
              <Button variant="ghost" size="sm" className="w-full" onClick={() => pick("")}>
                Effacer la date
              </Button>
            </div>
          ) : null}
        </PopoverContent>
      </Popover>
      {hint ? (
        <p id={hintId} className="text-xs text-zinc-500">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={errorId} className="text-sm text-red-700">
          {error}
        </p>
      ) : null}
    </div>
  );
}

/** The months the dropdowns offer: last year to five years ahead, and the picked day's */
function monthRange(selected: Date | undefined) {
  const thisYear = new Date().getFullYear();
  const year = selected?.getFullYear() ?? thisYear;

  return {
    startMonth: new Date(Math.min(thisYear - 1, year), 0),
    endMonth: new Date(Math.max(thisYear + 5, year), 11),
  };
}

/** "2027-01-15" as that day at midnight, local time */
function parseDay(value: string | undefined): Date | undefined {
  const match = value?.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) {
    return undefined;
  }
  const [year, month, day] = match.slice(1).map(Number);
  const date = new Date(year, month - 1, day);

  return date.getMonth() === month - 1 ? date : undefined;
}

function formatDay(date: Date): string {
  const pad = (part: number) => String(part).padStart(2, "0");

  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}
