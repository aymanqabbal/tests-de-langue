"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/TextField";
import * as authApi from "@/lib/api/endpoints/auth";
import { errorMessage } from "@/lib/api/error-messages";
import { toApiError } from "@/lib/api/errors";
import { hardNavigate } from "@/lib/utils/navigation";
import { safeRedirect } from "@/lib/utils/safe-redirect";
import { loginSchema } from "./schemas";

export type LoginNotice = "expired" | "registered";

const NOTICES: Record<LoginNotice, string> = {
  expired: "Votre session a expiré. Reconnectez-vous pour continuer.",
  registered: "Votre compte a été créé. Vous pouvez maintenant vous connecter.",
};

type LoginFormProps = {
  /** Page to open after signing in (only same-site paths are followed) */
  next?: string;
  notice?: LoginNotice;
};

export function LoginForm({ next, notice }: LoginFormProps) {
  const [formError, setFormError] = useState<string | null>(null);
  const [redirecting, setRedirecting] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  const onSubmit = handleSubmit(async (credentials) => {
    setFormError(null);
    try {
      await authApi.login(credentials);
    } catch (error) {
      setFormError(errorMessage(toApiError(error)));
      return;
    }

    setRedirecting(true);
    hardNavigate(safeRedirect(next));
  });

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-5">
      <div>
        <h1 className="text-xl font-semibold text-zinc-900">Connexion</h1>
        <p className="mt-1 text-sm text-zinc-600">Accédez à vos réservations de sessions.</p>
      </div>

      {formError ? <Alert>{formError}</Alert> : notice ? <Alert variant="info">{NOTICES[notice]}</Alert> : null}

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
        autoComplete="current-password"
        error={errors.password?.message}
        {...register("password")}
      />

      <Button type="submit" className="w-full" disabled={isSubmitting || redirecting}>
        {isSubmitting || redirecting ? "Connexion…" : "Se connecter"}
      </Button>

      <p className="text-center text-sm text-zinc-600">
        Pas encore de compte ?{" "}
        <Link href="/register" className="font-medium text-blue-700 hover:underline">
          Créer un compte
        </Link>
      </p>
    </form>
  );
}
