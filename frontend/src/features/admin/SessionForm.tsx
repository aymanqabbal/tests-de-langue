"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { DateField } from "@/components/ui/DateField";
import { SelectField } from "@/components/ui/SelectField";
import { TextField } from "@/components/ui/TextField";
import { TimeField } from "@/components/ui/TimeField";
import { LANGUAGE_OPTIONS } from "@/features/sessions/languages";
import type { SessionInput } from "@/lib/api/endpoints/admin-sessions";
import { errorMessage } from "@/lib/api/error-messages";
import { toApiError } from "@/lib/api/errors";
import type { TestSession } from "@/lib/api/types";
import { MAX_CAPACITY, sessionSchema, type SessionFormValues } from "./schemas";
import { DEFAULT_TIMEZONE, timezoneGroups } from "./timezones";

type Field = keyof SessionFormValues;

const FIELDS: readonly Field[] = ["language", "date", "time", "timezone", "location", "capacity"];

// Rules the API checks on the schedule as a whole
const VIOLATION_MESSAGES: Record<string, string> = {
  session_in_the_past: "La session doit commencer dans le futur.",
  nonexistent_local_time: "Cette heure n’existe pas ce jour-là dans ce fuseau horaire (changement d’heure).",
};

type SessionFormProps = {
  /** The session to edit, nothing to create one */
  session?: TestSession;
  submitLabel: string;
  /** Saves the session: an API error it throws is shown on the form */
  onSubmit: (input: SessionInput) => Promise<void>;
  cancelHref: string;
};

export function SessionForm({ session, submitLabel, onSubmit, cancelHref }: SessionFormProps) {
  const reserved = session ? session.capacity - session.seatsLeft : 0;
  const [formError, setFormError] = useState<string | null>(null);
  // Set once the session is saved: the page moves on, and a second submit
  // before it does would save the session again
  const [saved, setSaved] = useState(false);
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<SessionFormValues, unknown, SessionInput>({
    resolver: zodResolver(sessionSchema(reserved)),
    defaultValues: session
      ? {
          language: session.language,
          date: session.date,
          time: session.time,
          timezone: session.timezone,
          location: session.location,
          capacity: session.capacity,
        }
      : { language: undefined, date: "", time: "", timezone: DEFAULT_TIMEZONE, location: "" },
  });

  const submit = handleSubmit(async (input) => {
    setFormError(null);
    try {
      await onSubmit(input);
    } catch (error) {
      const apiError = toApiError(error);
      if (apiError.code === "capacity_below_reserved") {
        // Seats were booked since the page was loaded
        setError("capacity", { message: errorMessage(apiError) }, { shouldFocus: true });
        return;
      }

      const fieldErrors = apiError.violations.flatMap((violation) => {
        const field = FIELDS.find((name) => name === violation.propertyPath);
        return field ? [{ field, code: violation.code }] : [];
      });
      fieldErrors.forEach(({ field, code }, index) =>
        setError(
          field,
          { message: (code && VIOLATION_MESSAGES[code]) || "Cette valeur est invalide." },
          { shouldFocus: index === 0 },
        ),
      );
      if (fieldErrors.length === 0) {
        setFormError(errorMessage(apiError));
      }
      return;
    }

    setSaved(true);
  });

  return (
    <form onSubmit={submit} noValidate className="@container space-y-5">
      {formError ? <Alert>{formError}</Alert> : null}

      <div className="grid gap-5 @lg:grid-cols-2">
        <SelectField label="Langue" error={errors.language?.message} {...register("language")}>
          <option value="">Choisir une langue</option>
          {LANGUAGE_OPTIONS.map(({ value, label }) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </SelectField>

        <TextField
          label="Nombre de places"
          type="number"
          inputMode="numeric"
          min={Math.max(1, reserved)}
          max={MAX_CAPACITY}
          hint={reserved > 0 ? `Déjà réservées : ${reserved}.` : undefined}
          error={errors.capacity?.message}
          {...register("capacity", { valueAsNumber: true })}
        />

        <Controller
          control={control}
          name="date"
          render={({ field }) => <DateField label="Date" error={errors.date?.message} {...field} />}
        />

        <Controller
          control={control}
          name="time"
          render={({ field }) => <TimeField label="Heure" error={errors.time?.message} {...field} />}
        />

        <SelectField
          label="Fuseau horaire"
          hint="La date et l’heure sont celles du centre d’examen."
          error={errors.timezone?.message}
          className="@lg:col-span-2"
          {...register("timezone")}
        >
          {timezoneGroups(session?.timezone).map((group) => (
            <optgroup key={group.label} label={group.label}>
              {group.options.map(({ value, label }) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </optgroup>
          ))}
        </SelectField>

        <TextField
          label="Lieu"
          placeholder="Centre Opéra, 12 rue Auber, Paris"
          maxLength={255}
          error={errors.location?.message}
          className="@lg:col-span-2"
          {...register("location")}
        />
      </div>

      <div className="flex flex-wrap gap-3">
        <Button type="submit" disabled={isSubmitting || saved || (session !== undefined && !isDirty)}>
          {isSubmitting || saved ? "Enregistrement…" : submitLabel}
        </Button>
        <Button asChild variant="outline">
          <Link href={cancelHref}>Annuler</Link>
        </Button>
      </div>
    </form>
  );
}
