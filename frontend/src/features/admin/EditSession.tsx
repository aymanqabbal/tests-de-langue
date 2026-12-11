"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Alert } from "@/components/ui/alert";
import { RetryAlert } from "@/components/ui/RetryAlert";
import { Skeleton } from "@/components/ui/skeleton";
import { useApiQuery } from "@/hooks/useApiQuery";
import { updateSession } from "@/lib/api/endpoints/admin-sessions";
import { getSession } from "@/lib/api/endpoints/sessions";
import { errorMessage } from "@/lib/api/error-messages";
import { SessionForm } from "./SessionForm";

export function EditSession({ id }: { id: string }) {
  const router = useRouter();
  const { data: session, error, refetch } = useApiQuery(getSession, id);
  // Read once, when the page opens: the form may stay open past the start
  const [now] = useState(() => Date.now());

  if (error) {
    return error.status === 404 ? (
      <Alert>
        <p>
          {errorMessage({ code: "session_not_found" })}{" "}
          <Link href="/admin/sessions" className="font-medium underline">
            Retour aux sessions
          </Link>
        </p>
      </Alert>
    ) : (
      <RetryAlert message={errorMessage(error)} onRetry={refetch} />
    );
  }
  if (!session) {
    return (
      <Skeleton role="status" className="h-80 rounded-xl">
        <span className="sr-only">Chargement de la session…</span>
      </Skeleton>
    );
  }
  if (Date.parse(session.startsAt) <= now) {
    return <Alert>{errorMessage({ code: "session_started" })}</Alert>;
  }

  return (
    <SessionForm
      session={session}
      submitLabel="Enregistrer"
      cancelHref="/admin/sessions"
      onSubmit={async (input) => {
        await updateSession(session.id, input);
        router.push("/admin/sessions?notice=updated");
      }}
    />
  );
}
