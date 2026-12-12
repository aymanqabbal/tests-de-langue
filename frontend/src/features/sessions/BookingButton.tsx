"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { TestSession } from "@/lib/api/types";
import { sessionName } from "./format";

type BookingButtonProps = {
  session: TestSession;
  /** While the list reloads, what it shows may be out of date */
  disabled: boolean;
  onBook: (session: TestSession) => Promise<void>;
  onCancel: (reservationId: string, session: TestSession) => void;
};

/** Books the session, or cancels the booking the user already has */
export function BookingButton({ session, disabled, onBook, onCancel }: BookingButtonProps) {
  const [booking, setBooking] = useState(false);
  const name = sessionName(session);
  const reservationId = session.myReservationId;

  if (reservationId) {
    return (
      <div className="ml-auto flex items-center gap-2">
        <Badge variant="outline" className="h-auto px-2.5 py-1">
          Réservée
        </Badge>
        <Button variant="outline" disabled={disabled} onClick={() => onCancel(reservationId, session)}>
          Annuler<span className="sr-only"> la réservation de {name}</span>
        </Button>
      </div>
    );
  }

  const book = async () => {
    setBooking(true);
    await onBook(session);
    setBooking(false);
  };

  return (
    <Button
      variant="secondary"
      className="enabled:text-primary enabled:group-hover/card:bg-primary enabled:group-hover/card:text-primary-foreground"
      disabled={disabled || booking || session.isFull}
      onClick={book}
    >
      {booking ? "Réservation…" : "Réserver"}
      <span className="sr-only"> {name}</span>
    </Button>
  );
}
