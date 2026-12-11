"use client";

import { useRouter } from "next/navigation";
import { createSession } from "@/lib/api/endpoints/admin-sessions";
import { SessionForm } from "./SessionForm";

export function CreateSession() {
  const router = useRouter();

  return (
    <SessionForm
      submitLabel="Créer la session"
      cancelHref="/admin/sessions"
      onSubmit={async (input) => {
        await createSession(input);
        router.push("/admin/sessions?notice=created");
      }}
    />
  );
}
