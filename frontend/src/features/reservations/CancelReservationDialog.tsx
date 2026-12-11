"use client";

import { useState } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/Modal";
import { sessionMoment } from "@/features/sessions/format";
import { languageLabel } from "@/features/sessions/languages";
import { cancelReservation } from "@/lib/api/endpoints/reservations";
import { errorMessage } from "@/lib/api/error-messages";
import { toApiError } from "@/lib/api/errors";
import type { TestSession } from "@/lib/api/types";

type CancelReservationDialogProps = {
  reservationId: string;
  session: TestSession;
  onClose: () => void;
  onCancelled: () => void;
  /** The lists may be out of date: reload them */
  onConflict: () => void;
};

export function CancelReservationDialog({
  reservationId,
  session,
  onClose,
  onCancelled,
  onConflict,
}: CancelReservationDialogProps) {
  const [cancelling, setCancelling] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const confirm = async () => {
    setCancelling(true);
    setError(null);
    try {
      await cancelReservation(reservationId);
    } catch (caught) {
      const apiError = toApiError(caught);
      setCancelling(false);
      setError(errorMessage(apiError));
      if (apiError.status === 404 || apiError.status === 409) {
        onConflict();
      }
      return;
    }
    onCancelled();
  };

  return (
    <Modal title="Annuler cette réservation ?" onClose={onClose} locked={cancelling}>
      <p className="text-sm text-zinc-700">
        {languageLabel(session.language)} · {sessionMoment(session)} (heure locale)
        <br />
        <span className="break-words text-zinc-600">{session.location}</span>
      </p>
      <p className="text-sm text-zinc-700">Votre place sera remise à disposition.</p>
      {error ? <Alert>{error}</Alert> : null}
      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Button variant="outline" onClick={onClose} disabled={cancelling} autoFocus>
          Garder ma place
        </Button>
        <Button variant="destructive" onClick={confirm} disabled={cancelling}>
          {cancelling ? "Annulation…" : "Annuler la réservation"}
        </Button>
      </div>
    </Modal>
  );
}
