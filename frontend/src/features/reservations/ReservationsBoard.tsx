"use client";

import { useEffect, useState } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { SessionBrowser } from "@/features/sessions/SessionBrowser";
import { createReservation } from "@/lib/api/endpoints/reservations";
import { errorMessage } from "@/lib/api/error-messages";
import { toApiError } from "@/lib/api/errors";
import type { TestSession } from "@/lib/api/types";
import { CancelReservationDialog } from "./CancelReservationDialog";
import { MyReservations } from "./MyReservations";

type Notice = { variant: "success" | "destructive"; text: string };

/** A confirmation goes away by itself, an error stays until it is closed */
const CONFIRMATION_DURATION_MS = 5000;

/** The sessions to book next to the user's reservations, kept in step with each other */
export function ReservationsBoard() {
  const [version, setVersion] = useState(0);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [toCancel, setToCancel] = useState<{ reservationId: string; session: TestSession } | null>(null);
  const reload = () => setVersion((value) => value + 1);

  useEffect(() => {
    if (notice?.variant !== "success") {
      return;
    }
    const timer = setTimeout(() => setNotice(null), CONFIRMATION_DURATION_MS);

    return () => clearTimeout(timer);
  }, [notice]);

  const book = async (session: TestSession) => {
    setNotice(null);
    try {
      await createReservation(session.id);
      setNotice({ variant: "success", text: "Votre place est réservée." });
    } catch (caught) {
      setNotice({ variant: "destructive", text: errorMessage(toApiError(caught)) });
    }
    // After a refusal too: the list was out of date
    reload();
  };

  const askToCancel = (reservationId: string, session: TestSession) => {
    setNotice(null);
    setToCancel({ reservationId, session });
  };

  return (
    <div className="grid gap-10 lg:grid-cols-3 lg:gap-12 lg:items-start">
      {/* First on small screens, in the right column on large ones */}
      <section aria-labelledby="reservations-title" className="space-y-4 lg:sticky lg:top-20 lg:order-last">
        <h2 id="reservations-title" className="text-sm font-medium text-zinc-500">
          Mes réservations
        </h2>
        <MyReservations version={version} onCancel={askToCancel} />
      </section>

      <section aria-labelledby="sessions-title" className="min-w-0 space-y-4 lg:col-span-2">
        <h2 id="sessions-title" className="text-sm font-medium text-zinc-500">
          Sessions à venir
        </h2>
        <SessionBrowser version={version} onBook={book} onCancel={askToCancel} />
      </section>

      {/* Pinned to the bottom of the screen: the button clicked may be far down the list */}
      {notice ? (
        <div className="fixed inset-x-4 bottom-4 z-40 mx-auto max-w-md animate-in duration-300 fade-in-0 slide-in-from-bottom-4">
          <Alert variant={notice.variant} className="shadow-lg">
            <div className="flex items-center justify-between gap-3">
              <span>{notice.text}</span>
              <Button variant="ghost" size="sm" onClick={() => setNotice(null)}>
                Fermer
              </Button>
            </div>
          </Alert>
        </div>
      ) : null}

      {toCancel ? (
        <CancelReservationDialog
          {...toCancel}
          onClose={() => setToCancel(null)}
          onConflict={reload}
          onCancelled={() => {
            setToCancel(null);
            setNotice({ variant: "success", text: "Votre réservation est annulée." });
            reload();
          }}
        />
      ) : null}
    </div>
  );
}
