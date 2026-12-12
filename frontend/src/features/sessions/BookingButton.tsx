"use client";

import { CheckIcon } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import type { TestSession } from "@/lib/api/types";
import { sessionName } from "./format";

type BookingButtonProps = {
  session: TestSession;
  /** While the list reloads, what it shows may be out of date */
  disabled: boolean;
  onBook: (session: TestSession) => Promise<void>;
};

/** Books the session. A booked one is cancelled from my reservations. */
export function BookingButton({ session, disabled, onBook }: BookingButtonProps) {
  const [booking, setBooking] = useState(false);
  const name = sessionName(session);

  if (session.myReservationId) {
    return (
      <Button variant="secondary" disabled className="text-muted-foreground disabled:opacity-100">
        <CheckIcon aria-hidden="true" data-icon="inline-start" />
        Réservée
        <span className="sr-only"> {name}</span>
      </Button>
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
      className="enabled:text-primary"
      disabled={disabled || booking || session.isFull}
      onClick={book}
    >
      {booking ? "Réservation…" : "Réserver"}
      <span className="sr-only"> {name}</span>
    </Button>
  );
}
