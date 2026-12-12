"use client";

import { ClockIcon } from "lucide-react";
import { useId, useRef, useState, type KeyboardEvent, type Ref } from "react";
import { cx } from "@/lib/utils/cx";
import { Button } from "./button";
import { Label } from "./label";
import { Popover, PopoverContent, PopoverTrigger } from "./popover";

type TimeFieldProps = {
  label: string;
  /** "14:30", or "" while no time is picked */
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  ref?: Ref<HTMLButtonElement>;
  name?: string;
  disabled?: boolean;
  placeholder?: string;
  error?: string;
  hint?: string;
  className?: string;
};

type Draft = { hour?: string; minute?: string };

const pad = (part: number) => String(part).padStart(2, "0");
const HOURS = Array.from({ length: 24 }, (_, hour) => pad(hour));
const MINUTES = Array.from({ length: 12 }, (_, step) => pad(step * 5));
// Where the hours open while nothing is picked: sessions take place during the day
const FIRST_HOUR = "09";

/** A shadcn time picker (Popover with an hours and a minutes column), wired as a labelled form field */
export function TimeField({
  label,
  value,
  onChange,
  onBlur,
  ref,
  name,
  disabled,
  placeholder = "Choisir une heure",
  error,
  hint,
  className,
}: TimeFieldProps) {
  const id = useId();
  const labelId = `${id}-label`;
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const describedBy = cx(hint && hintId, error && errorId) || undefined;
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<Draft>({});
  const contentRef = useRef<HTMLDivElement>(null);
  const selected = parseTime(value);

  const toggle = (next: boolean) => {
    if (next) {
      setDraft(selected);
    }
    setOpen(next);
  };

  const pickHour = (hour: string) => {
    // The minutes default to :00, so the field is never left half filled
    const minute = draft.minute ?? "00";
    setDraft({ hour, minute });
    onChange(`${hour}:${minute}`);
    // The field was empty and the minute picked first: the time is complete
    if (!selected.hour && draft.minute) {
      setOpen(false);
    } else {
      focusColumn(contentRef.current, 1);
    }
  };

  const pickMinute = (minute: string) => {
    setDraft({ ...draft, minute });
    if (draft.hour) {
      onChange(`${draft.hour}:${minute}`);
      setOpen(false);
    } else {
      focusColumn(contentRef.current, 0);
    }
  };

  return (
    <div className={cx("space-y-1.5", className)}>
      <Label id={labelId} className="text-zinc-800">
        {label}
      </Label>
      <Popover open={open} onOpenChange={toggle}>
        <PopoverTrigger asChild>
          <Button
            ref={ref}
            id={id}
            name={name}
            disabled={disabled}
            variant="outline"
            // Read as "Heure, 14:30"
            aria-labelledby={`${labelId} ${id}`}
            aria-invalid={error ? true : undefined}
            aria-describedby={describedBy}
            onBlur={onBlur}
            className="h-10 w-full justify-between border-input px-3 font-normal"
          >
            <span className={cx("truncate tabular-nums", !selected.hour && "text-muted-foreground")}>
              {selected.hour ? `${selected.hour}:${selected.minute}` : placeholder}
            </span>
            <ClockIcon aria-hidden="true" className="text-muted-foreground" />
          </Button>
        </PopoverTrigger>
        <PopoverContent
          ref={contentRef}
          align="start"
          // Keeps a gap from the edges of the window when there is little room
          collisionPadding={16}
          aria-label={`${label} : choisir une heure`}
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            const content = contentRef.current;
            content?.querySelectorAll<HTMLElement>('[role="listbox"]').forEach(centerTabStop);
            focusColumn(content, 0);
          }}
          // As wide as the field, like a select
          className="w-(--radix-popover-trigger-width) min-w-44 flex-row gap-0 divide-x divide-border p-0"
        >
          <Column title="Heures" options={HOURS} selected={draft.hour} fallback={FIRST_HOUR} onPick={pickHour} />
          <Column
            title="Minutes"
            options={withPicked(MINUTES, draft.minute)}
            selected={draft.minute}
            fallback="00"
            onPick={pickMinute}
          />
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

type ColumnProps = {
  title: string;
  options: string[];
  selected: string | undefined;
  /** The option that takes the focus while none is selected */
  fallback: string;
  onPick: (option: string) => void;
};

/** Options to pick from, browsed with the arrow keys: one tab stop per column */
function Column({ title, options, selected, fallback, onPick }: ColumnProps) {
  const titleId = useId();
  const tabStop = selected ?? fallback;

  const move = (event: KeyboardEvent<HTMLDivElement>) => {
    const items = Array.from(event.currentTarget.querySelectorAll<HTMLElement>('[role="option"]'));
    const current = items.findIndex((item) => item === document.activeElement);
    const target = { ArrowDown: current + 1, ArrowUp: current - 1, Home: 0, End: items.length - 1 }[event.key];
    if (target === undefined) {
      return;
    }
    event.preventDefault();
    items[Math.min(Math.max(target, 0), items.length - 1)]?.focus();
  };

  return (
    <div className="flex min-w-0 flex-1 flex-col">
      <p
        id={titleId}
        className="border-b border-border px-2 py-1.5 text-center text-xs font-medium text-muted-foreground"
      >
        {title}
      </p>
      <div
        role="listbox"
        aria-labelledby={titleId}
        onKeyDown={move}
        className="relative flex max-h-56 flex-col gap-0.5 overflow-y-auto overscroll-contain p-1.5 [scrollbar-width:thin]"
      >
        {options.map((option) => (
          <Button
            key={option}
            role="option"
            aria-selected={option === selected}
            tabIndex={option === tabStop ? 0 : -1}
            variant={option === selected ? "default" : "ghost"}
            size="sm"
            className="w-full shrink-0 tabular-nums"
            onClick={() => onPick(option)}
          >
            {option}
          </Button>
        ))}
      </div>
    </div>
  );
}

/** "14:30" as its hour and minute, nothing for anything else */
function parseTime(value: string): Draft {
  const match = value.match(/^([01]\d|2[0-3]):([0-5]\d)$/);

  return match ? { hour: match[1], minute: match[2] } : {};
}

/** The minutes offered, with the picked one even off the 5-minute steps (a session saved through the API) */
function withPicked(options: string[], picked: string | undefined): string[] {
  return picked && !options.includes(picked) ? [...options, picked].sort() : options;
}

/** Focuses the tab stop of the hours (0) or minutes (1) column */
function focusColumn(content: HTMLElement | null, column: number) {
  const list = content?.querySelectorAll<HTMLElement>('[role="listbox"]')[column];
  list?.querySelector<HTMLElement>('[tabindex="0"]')?.focus({ preventScroll: true });
}

/** Scrolls a column so its tab stop sits in the middle, without moving the page */
function centerTabStop(list: HTMLElement) {
  const item = list.querySelector<HTMLElement>('[tabindex="0"]');
  if (item) {
    list.scrollTop = item.offsetTop - (list.clientHeight - item.offsetHeight) / 2;
  }
}
