import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { SeatsBadge } from "@/features/sessions/SessionCard";
import { sessionMoment, sessionName } from "@/features/sessions/format";
import { languageLabel } from "@/features/sessions/languages";
import type { TestSession } from "@/lib/api/types";
import { reservationCountLabel, reservedSeats } from "./format";

type AdminSessionRowProps = {
  session: TestSession;
  /** Sessions that have started can't be edited any more */
  editable: boolean;
  onDelete: (session: TestSession) => void;
};

/** Lays itself out from the width of the closest @container */
export function AdminSessionRow({ session, editable, onDelete }: AdminSessionRowProps) {
  const moment = sessionMoment(session);
  const name = sessionName(session);
  const reserved = reservedSeats(session);

  return (
    <Card asChild className="gap-4 p-4 @4xl:flex-row @4xl:items-center @4xl:justify-between @4xl:gap-6">
      <article>
        <div className="min-w-0 flex-1 space-y-1">
          <h3 className="font-semibold text-zinc-900">{languageLabel(session.language)}</h3>
          <p className="text-sm text-zinc-700">
            <time dateTime={session.startsAt}>{moment}</time>{" "}
            <span className="whitespace-nowrap text-zinc-500">({session.timezone})</span>
          </p>
          <p className="text-sm break-words text-zinc-600">{session.location}</p>
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-3 @4xl:shrink-0 @4xl:justify-end">
          <div className="flex flex-wrap items-center gap-2 text-sm text-zinc-600">
            <span>
              {reservationCountLabel(reserved)} · {session.capacity} place{session.capacity > 1 ? "s" : ""}
            </span>
            {editable ? <SeatsBadge session={session} /> : null}
            <Button asChild variant="link" className="h-auto p-0">
              <Link href={`/admin/sessions/${session.id}/reservations`}>
                Voir les réservations<span className="sr-only"> de {name}</span>
              </Link>
            </Button>
          </div>

          <div className="ml-auto flex gap-2 @4xl:ml-0">
            {editable ? (
              <Button asChild variant="outline" className="px-3">
                <Link href={`/admin/sessions/${session.id}`}>
                  Modifier<span className="sr-only"> {name}</span>
                </Link>
              </Button>
            ) : null}
            <Button variant="outline" className="px-3" onClick={() => onDelete(session)}>
              Supprimer<span className="sr-only"> {name}</span>
            </Button>
          </div>
        </div>
      </article>
    </Card>
  );
}
