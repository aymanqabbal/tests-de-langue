"use client";

import { useState } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/Modal";
import { cancelReservation } from "@/lib/api/endpoints/reservations";
import { errorMessage } from "@/lib/api/error-messages";
import { toApiError } from "@/lib/api/errors";
import type { SessionReservation } from "@/lib/api/types";

type RemoveReservationDialogProps = {
  reservation: SessionReservation;
  onClose: () => void;
  onRemoved: () => void;
  /** The list may be out of date: reload it */
  onConflict: () => void;
};

/** Asks the admin to confirm before cancelling someone else's reservation */
export function RemoveReservationDialog({ reservation, onClose, onRemoved, onConflict }: RemoveReservationDialogProps) {
  const [cancelling, setCancelling] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // The API's answer is final (gone, started...): trying again can only fail
  const [refused, setRefused] = useState(false);

  const confirm = async () => {
    setCancelling(true);
    setError(null);
    try {
      await cancelReservation(reservation.id);
    } catch (caught) {
      const apiError = toApiError(caught);
      setCancelling(false);
      setError(errorMessage(apiError));
      if (apiError.status === 404 || apiError.status === 409) {
        setRefused(true);
        onConflict();
      }
      return;
    }
    onRemoved();
  };

  return (
    <Modal title="Annuler cette réservation ?" onClose={onClose} locked={cancelling}>
      <p className="text-sm text-zinc-700">
        <span className="font-medium break-words">{reservation.user.name}</span>
        <br />
        <span className="break-all text-zinc-600">{reservation.user.email}</span>
      </p>
      <p className="text-sm text-zinc-700">La place sera remise à disposition.</p>
      {error ? <Alert>{error}</Alert> : null}
      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        {/* The key moves the focus to "Fermer" once the action is gone */}
        <Button key={refused ? "close" : "keep"} variant="outline" onClick={onClose} disabled={cancelling} autoFocus>
          {refused ? "Fermer" : "Garder la réservation"}
        </Button>
        {refused ? null : (
          <Button variant="destructive" onClick={confirm} disabled={cancelling}>
            {cancelling ? "Annulation…" : "Annuler la réservation"}
          </Button>
        )}
      </div>
    </Modal>
  );
}
