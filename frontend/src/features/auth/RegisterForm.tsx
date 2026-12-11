"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { TextField } from "@/components/ui/TextField";
import * as authApi from "@/lib/api/endpoints/auth";
import { errorMessage } from "@/lib/api/error-messages";
import { toApiError } from "@/lib/api/errors";
import { hardNavigate } from "@/lib/utils/navigation";
import { DEFAULT_AFTER_LOGIN } from "@/lib/utils/safe-redirect";
import { registerSchema } from "./schemas";

const FIELDS = ["name", "email", "password"] as const;

export function RegisterForm() {
  const [formError, setFormError] = useState<string | null>(null);
  const [redirecting, setRedirecting] = useState(false);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(registerSchema),
    defaultValues: { name: "", email: "", password: "", passwordConfirmation: "" },
  });

  const onSubmit = handleSubmit(async ({ name, email, password }) => {
    setFormError(null);
    let result;
    try {
      result = await authApi.register({ name, email, password });
    } catch (error) {
      const apiError = toApiError(error);
      if (apiError.code === "email_already_used") {
        setError("email", { message: errorMessage(apiError) }, { shouldFocus: true });
        return;
      }

      // The form checks the same rules as the API, so this is unlikely
      const fields = apiError.violations
        .map((violation) => violation.propertyPath)
        .filter((path): path is (typeof FIELDS)[number] => FIELDS.some((field) => field === path));
      fields.forEach((field) => setError(field, { message: "Cette valeur est invalide." }));
      if (fields.length === 0) {
        setFormError(errorMessage(apiError));
      }
      return;
    }

    setRedirecting(true);
    hardNavigate(result.authenticated ? DEFAULT_AFTER_LOGIN : "/login?registered=1");
  });

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-5">
      <div>
        <h1 className="text-xl font-semibold text-zinc-900">Créer un compte</h1>
        <p className="mt-1 text-sm text-zinc-600">Pour réserver vos sessions de tests de langue.</p>
      </div>

      {formError ? <Alert>{formError}</Alert> : null}

      <TextField label="Nom complet" autoComplete="name" error={errors.name?.message} {...register("name")} />
      <TextField
        label="Adresse email"
        type="email"
        autoComplete="email"
        error={errors.email?.message}
        {...register("email")}
      />
      <TextField
        label="Mot de passe"
        type="password"
        autoComplete="new-password"
        hint="8 caractères minimum."
        error={errors.password?.message}
        {...register("password")}
      />
      <TextField
        label="Confirmer le mot de passe"
        type="password"
        autoComplete="new-password"
        error={errors.passwordConfirmation?.message}
        {...register("passwordConfirmation")}
      />

      <Button type="submit" className="w-full" disabled={isSubmitting || redirecting}>
        {isSubmitting || redirecting ? "Création du compte…" : "Créer mon compte"}
      </Button>

      <p className="text-center text-sm text-zinc-600">
        Déjà un compte ?{" "}
        <Link href="/login" className="font-medium text-blue-700 hover:underline">
          Se connecter
        </Link>
      </p>
    </form>
  );
}
