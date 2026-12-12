"use client";

import { useState } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/Modal";
import { sessionMoment } from "@/features/sessions/format";
import { languageLabel } from "@/features/sessions/languages";
import { deleteSession } from "@/lib/api/endpoints/admin-sessions";
import { errorMessage } from "@/lib/api/error-messages";
import { toApiError } from "@/lib/api/errors";
import type { TestSession } from "@/lib/api/types";
import { reservationCountLabel, reservedSeats } from "./format";

type DeleteSessionDialogProps = {
  session: TestSession;
  /** Whether the session can still be edited (it hasn't started) */
  editable: boolean;
  onClose: () => void;
  onDeleted: () => void;
  /** The list may be out of date: reload it */
  onConflict: () => void;
};

export function DeleteSessionDialog({ session, editable, onClose, onDeleted, onConflict }: DeleteSessionDialogProps) {
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // The API's answer is final (gone, started...): trying again can only fail
  const [refused, setRefused] = useState(false);
  const reserved = reservedSeats(session);

  const confirm = async () => {
    setDeleting(true);
    setError(null);
    try {
      await deleteSession(session.id);
    } catch (caught) {
      const apiError = toApiError(caught);
      setDeleting(false);
      setError(errorMessage(apiError));
      if (apiError.status === 404 || apiError.status === 409) {
        setRefused(true);
        onConflict();
      }
      return;
    }
    onDeleted();
  };

  const summary = (
    <p className="text-sm text-zinc-700">
      {languageLabel(session.language)} · {sessionMoment(session)} (heure locale)
      <br />
      <span className="break-words text-zinc-600">{session.location}</span>
    </p>
  );

  // The API would refuse: say so straight away
  if (reserved > 0) {
    return (
      <Modal title="Suppression impossible" onClose={onClose}>
        {summary}
        <p className="text-sm text-zinc-700">
          Cette session a {reservationCountLabel(reserved)} : elle ne peut pas être supprimée.
          {editable ? " Vous pouvez toujours modifier ses informations." : null}
        </p>
        <div className="flex justify-end">
          <Button variant="outline" onClick={onClose} autoFocus>
            Fermer
          </Button>
        </div>
      </Modal>
    );
  }

  return (
    <Modal title="Supprimer cette session ?" onClose={onClose} locked={deleting}>
      {summary}
      <p className="text-sm text-zinc-700">Elle sera définitivement supprimée.</p>
      {error ? <Alert>{error}</Alert> : null}
      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        {/* The key moves the focus to "Fermer" once the action is gone */}
        <Button key={refused ? "close" : "keep"} variant="outline" onClick={onClose} disabled={deleting} autoFocus>
          {refused ? "Fermer" : "Annuler"}
        </Button>
        {refused ? null : (
          <Button variant="destructive" onClick={confirm} disabled={deleting}>
            {deleting ? "Suppression…" : "Supprimer"}
          </Button>
        )}
      </div>
    </Modal>
  );
}
