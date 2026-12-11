import { z } from "zod";

// Same rules as the API (RegisterRequest, UpdateProfileRequest), with French messages

export const nameField = z
  .string()
  .trim()
  .min(2, "Le nom doit contenir au moins 2 caractères.")
  .max(100, "Le nom ne peut pas dépasser 100 caractères.");

export const emailField = z
  .string()
  .trim()
  .min(1, "Saisissez votre adresse email.")
  .max(180, "L’adresse email ne peut pas dépasser 180 caractères.")
  .pipe(z.email("Saisissez une adresse email valide."));

export const loginSchema = z.object({
  email: emailField,
  password: z.string().min(1, "Saisissez votre mot de passe."),
});

export const registerSchema = z
  .object({
    name: nameField,
    email: emailField,
    password: z
      .string()
      .min(8, "Le mot de passe doit contenir au moins 8 caractères.")
      .max(4096, "Le mot de passe est trop long."),
    passwordConfirmation: z.string().min(1, "Confirmez votre mot de passe."),
  })
  .refine((values) => values.password === values.passwordConfirmation, {
    path: ["passwordConfirmation"],
    error: "Les mots de passe ne correspondent pas.",
  });
