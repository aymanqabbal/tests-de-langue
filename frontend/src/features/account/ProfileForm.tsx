"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/TextField";
import { Toast } from "@/components/ui/Toast";
import { useCurrentUser } from "@/features/auth/CurrentUserProvider";
import * as meApi from "@/lib/api/endpoints/me";
import type { ProfileChanges } from "@/lib/api/endpoints/me";
import { errorMessage } from "@/lib/api/error-messages";
import { toApiError, violationFields } from "@/lib/api/errors";
import type { User } from "@/lib/api/types";
import { profileSchema } from "./schemas";

const FIELDS = ["name", "email"] as const;

export function ProfileForm() {
  const { user, setUser } = useCurrentUser();
  const [formError, setFormError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isDirty, isSubmitting },
  } = useForm({
    resolver: zodResolver(profileSchema),
    defaultValues: { name: user.name, email: user.email },
  });

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    setSaved(false);

    const changes = changedFields(user, values);
    // Only spaces or the case of the email changed: nothing to save
    if (Object.keys(changes).length === 0) {
      reset({ name: user.name, email: user.email });
      return;
    }

    let updated;
    try {
      updated = await meApi.updateProfile(changes);
    } catch (error) {
      const apiError = toApiError(error);
      if (apiError.code === "email_already_used") {
        setError("email", { message: errorMessage(apiError) }, { shouldFocus: true });
        return;
      }

      // The form checks the same rules as the API, so this is unlikely
      const fields = violationFields(apiError, FIELDS);
      fields.forEach((field) => setError(field, { message: "Cette valeur est invalide." }));
      if (fields.length === 0) {
        setFormError(errorMessage(apiError));
      }
      return;
    }

    // The header and the rest of the app show the new values straight away
    setUser(updated);
    reset({ name: updated.name, email: updated.email });
    setSaved(true);
  });

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-5">
      {formError ? <Alert>{formError}</Alert> : null}
      <Toast
        message={saved && !isDirty ? { variant: "success", text: "Vos informations ont été enregistrées." } : null}
        onClose={() => setSaved(false)}
      />

      <TextField label="Nom complet" autoComplete="name" error={errors.name?.message} {...register("name")} />
      <TextField
        label="Adresse email"
        type="email"
        autoComplete="email"
        hint="Elle vous sert à vous connecter."
        error={errors.email?.message}
        {...register("email")}
      />

      <div className="flex flex-wrap gap-3">
        <Button type="submit" disabled={!isDirty || isSubmitting}>
          {isSubmitting ? "Enregistrement…" : "Enregistrer"}
        </Button>
        <Button
          variant="outline"
          disabled={!isDirty || isSubmitting}
          onClick={() => {
            setFormError(null);
            reset();
          }}
        >
          Annuler
        </Button>
      </div>
    </form>
  );
}

/** The fields whose value really differs from the saved one */
function changedFields(user: User, values: { name: string; email: string }): ProfileChanges {
  const changes: ProfileChanges = {};
  if (values.name !== user.name) {
    changes.name = values.name;
  }
  if (values.email.toLowerCase() !== user.email) {
    changes.email = values.email;
  }

  return changes;
}
