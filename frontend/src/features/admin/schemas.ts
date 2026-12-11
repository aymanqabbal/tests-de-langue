import { z } from "zod";
import { LANGUAGE_CODES } from "@/lib/api/types";

// Same rules as the API (TestSessionInput), with French messages
export const MAX_CAPACITY = 500;

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

/** A day that exists: "2027-02-30" is rejected */
function isRealDate(value: string): boolean {
  const date = new Date(`${value}T00:00:00Z`);

  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

/**
 * @param reserved seats already booked: the capacity can't go below them
 */
export function sessionSchema(reserved = 0) {
  const minCapacity = Math.max(1, reserved);

  return z.object({
    language: z.enum(LANGUAGE_CODES, { error: "Choisissez une langue." }),
    date: z
      .string()
      .regex(DATE, "Saisissez une date.")
      .refine(isRealDate, "Saisissez une date valide."),
    time: z.string().regex(TIME, "Saisissez une heure."),
    timezone: z.string().min(1, "Choisissez un fuseau horaire."),
    location: z
      .string()
      .trim()
      .min(1, "Saisissez le lieu.")
      .max(255, "Le lieu ne peut pas dépasser 255 caractères."),
    capacity: z
      .number({ error: "Saisissez le nombre de places." })
      .int("Saisissez un nombre entier.")
      .min(
        minCapacity,
        reserved > 1 ? `${reserved} places sont déjà réservées : prévoyez-en au moins autant.` : `Prévoyez au moins ${minCapacity} place.`,
      )
      .max(MAX_CAPACITY, `${MAX_CAPACITY} places au maximum.`),
  });
}

export type SessionFormValues = z.input<ReturnType<typeof sessionSchema>>;
