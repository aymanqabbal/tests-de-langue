"use client";

import { useLayoutEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/EmptyState";
import { RetryAlert } from "@/components/ui/RetryAlert";
import { Skeleton } from "@/components/ui/skeleton";
import { sessionMoment, sessionName } from "@/features/sessions/format";
import { languageLabel } from "@/features/sessions/languages";
import { useApiQuery } from "@/hooks/useApiQuery";
import { listMyReservations } from "@/lib/api/endpoints/reservations";
import { errorMessage } from "@/lib/api/error-messages";
import type { Reservation, TestSession } from "@/lib/api/types";

type MyReservationsProps = {
  /** Changes after a booking or a cancellation: the list is loaded again */
  version: number;
  onCancel: (reservationId: string, session: TestSession) => void;
};

export function MyReservations({ version, onCancel }: MyReservationsProps) {
  const { data, error, refetch } = useApiQuery((_: number, signal) => listMyReservations(signal), version);
  const listRef = useRef<HTMLDivElement>(null);
  const tops = useRef(new Map<string, number>());

  // When a reservation goes, the ones below glide up from where they were
  useLayoutEffect(() => {
    for (const item of listRef.current?.querySelectorAll<HTMLElement>("li[data-id]") ?? []) {
      const id = String(item.dataset.id);
      const shift = (tops.current.get(id) ?? item.offsetTop) - item.offsetTop;
      if (shift !== 0) {
        item.animate?.({ transform: [`translateY(${shift}px)`, "none"] }, { duration: 250, easing: "ease-out" });
      }
      tops.current.set(id, item.offsetTop);
    }
  });

  if (error) {
    return <RetryAlert message={errorMessage(error)} onRetry={refetch} />;
  }
  if (!data) {
    return (
      <div role="status">
        <span className="sr-only">Chargement de vos réservations…</span>
        {/* Shaped like a reservation, so the column doesn't jump when it arrives */}
        <Card aria-hidden="true" className="relative ticket-5 gap-2 p-4 pl-9">
          <div className="absolute inset-y-0 left-0 w-(--stub) bg-muted" />
          <Skeleton className="h-5 w-24" />
          <Skeleton className="h-4 w-48 max-w-full" />
          <Skeleton className="h-4 w-32" />
        </Card>
      </div>
    );
  }
  if (data.length === 0) {
    return (
      <EmptyState title="Aucune réservation pour le moment.">
        <p className="text-sm text-zinc-600">Choisissez une session pour réserver votre place.</p>
      </EmptyState>
    );
  }

  const upcoming = data.filter((reservation) => reservation.canCancel);
  // Latest first
  const past = data.filter((reservation) => !reservation.canCancel).reverse();

  return (
    <div ref={listRef} className="relative space-y-5">
      <ReservationGroup
        title="À venir"
        reservations={upcoming}
        empty="Aucune réservation à venir."
        onCancel={onCancel}
      />
      {past.length > 0 ? <ReservationGroup title="Passées" reservations={past} onCancel={onCancel} /> : null}
    </div>
  );
}

type ReservationGroupProps = {
  title: string;
  reservations: Reservation[];
  empty?: string;
  onCancel: MyReservationsProps["onCancel"];
};

function ReservationGroup({ title, reservations, empty, onCancel }: ReservationGroupProps) {
  return (
    <div className="space-y-2">
      <h3 className="text-xs font-medium text-zinc-500">{title}</h3>
      {reservations.length === 0 ? (
        <p className="text-sm text-zinc-600">{empty}</p>
      ) : (
        <ul aria-label={title} className="space-y-2">
          {reservations.map(({ id, canCancel, session }) => (
            <li key={id} data-id={id} className="animate-in duration-300 ease-out fade-in-0 slide-in-from-bottom-1">
              <Card className="relative ticket-5 flex-row items-start justify-between gap-3 p-4 pl-9 before:absolute before:inset-y-0 before:left-0 before:w-(--stub) before:bg-muted not-has-[button]:opacity-80 has-[button]:before:bg-primary">
                <div className="min-w-0 space-y-0.5">
                  <p className="font-semibold text-zinc-900">{languageLabel(session.language)}</p>
                  <p className="text-sm text-zinc-700 tabular-nums">
                    <time dateTime={session.startsAt}>{sessionMoment(session)}</time>
                  </p>
                  <p className="text-sm break-words text-zinc-600">{session.location}</p>
                </div>
                {canCancel ? (
                  <Button variant="outline" size="sm" className="shrink-0" onClick={() => onCancel(id, session)}>
                    Annuler<span className="sr-only"> la réservation de {sessionName(session)}</span>
                  </Button>
                ) : null}
              </Card>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
