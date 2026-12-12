"use client";

import Link from "next/link";
import { useState } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/EmptyState";
import { InitialsAvatar } from "@/components/ui/InitialsAvatar";
import { RetryAlert } from "@/components/ui/RetryAlert";
import { Toast } from "@/components/ui/Toast";
import { Skeleton } from "@/components/ui/skeleton";
import { sessionMoment } from "@/features/sessions/format";
import { languageLabel } from "@/features/sessions/languages";
import { useApiQuery } from "@/hooks/useApiQuery";
import { listSessionReservations } from "@/lib/api/endpoints/admin-sessions";
import { getSession } from "@/lib/api/endpoints/sessions";
import { errorMessage } from "@/lib/api/error-messages";
import type { SessionReservation } from "@/lib/api/types";
import { formatLongDate } from "@/lib/utils/format-date";
import { reservationCountLabel } from "./format";
import { RemoveReservationDialog } from "./RemoveReservationDialog";

/** Who booked a session. The admin can cancel a reservation until it starts. */
export function SessionReservations({ id }: { id: string }) {
  const session = useApiQuery(getSession, id);
  const reservations = useApiQuery(listSessionReservations, id);
  const [toRemove, setToRemove] = useState<SessionReservation | null>(null);
  const [removed, setRemoved] = useState(false);
  // Read once, when the page opens: the API refuses a cancellation after the start
  const [now] = useState(() => Date.now());

  const reload = () => {
    session.refetch();
    reservations.refetch();
  };

  const error = session.error ?? reservations.error;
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
      <RetryAlert message={errorMessage(error)} onRetry={reload} />
    );
  }
  if (!session.data || !reservations.data) {
    return (
      <Skeleton role="status" className="h-60 rounded-xl">
        <span className="sr-only">Chargement des réservations…</span>
      </Skeleton>
    );
  }

  const { language, startsAt, timezone, location, capacity } = session.data;
  const cancellable = Date.parse(startsAt) > now;

  return (
    <div className="space-y-4">
      <div className="space-y-1">
        <h2 className="font-semibold text-zinc-900">{languageLabel(language)}</h2>
        <p className="text-sm text-zinc-700">
          <time dateTime={startsAt}>{sessionMoment(session.data)}</time>{" "}
          <span className="whitespace-nowrap text-zinc-500">({timezone})</span>
        </p>
        <p className="text-sm break-words text-zinc-600">{location}</p>
        <p className="text-sm text-zinc-600">
          {reservationCountLabel(reservations.data.length)} · {capacity} place{capacity > 1 ? "s" : ""}
        </p>
      </div>

      <Toast
        message={removed ? { variant: "success", text: "La réservation a été annulée." } : null}
        onClose={() => setRemoved(false)}
      />

      {reservations.data.length === 0 ? (
        <EmptyState title="Aucune réservation pour cette session." />
      ) : (
        <ul aria-label="Réservations" className="space-y-2">
          {reservations.data.map((reservation) => (
            <li key={reservation.id}>
              <Card className="flex-row flex-wrap items-center justify-between gap-3 p-4">
                <div className="flex min-w-0 items-center gap-3">
                  <InitialsAvatar name={reservation.user.name} className="size-10 text-sm" />
                  <div className="min-w-0 space-y-0.5">
                    <p className="font-semibold break-words text-zinc-900">{reservation.user.name}</p>
                    <p className="text-sm break-all text-zinc-700">{reservation.user.email}</p>
                    <p className="text-sm text-zinc-600">
                      Réservée le{" "}
                      <time dateTime={reservation.reservedAt}>{formatLongDate(reservation.reservedAt)}</time>
                    </p>
                  </div>
                </div>
                {cancellable ? (
                  <Button
                    variant="outline"
                    // Stays on the right when a narrow screen pushes it to its own line
                    className="ml-auto"
                    onClick={() => {
                      setRemoved(false);
                      setToRemove(reservation);
                    }}
                  >
                    Annuler<span className="sr-only"> la réservation de {reservation.user.name}</span>
                  </Button>
                ) : null}
              </Card>
            </li>
          ))}
        </ul>
      )}

      {toRemove ? (
        <RemoveReservationDialog
          reservation={toRemove}
          onClose={() => setToRemove(null)}
          onConflict={reload}
          onRemoved={() => {
            setToRemove(null);
            setRemoved(true);
            reload();
          }}
        />
      ) : null}
    </div>
  );
}
