import type { CSSProperties, ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import type { TestSession } from "@/lib/api/types";
import { cx } from "@/lib/utils/cx";
import { formatLocalDate, seatsLabel, shortMonth } from "./format";
import { languageLabel } from "./languages";

/** Lays itself out from the width of the closest @container */
export function SessionCard({ session, action }: { session: TestSession; action?: ReactNode }) {
  return (
    <Card
      asChild
      className="relative ticket-10 gap-3 p-4 pl-13 transition-[box-shadow,color] duration-200 ease-out hover:shadow-xs hover:ring-foreground/20 @xl:flex-row @xl:items-center @xl:justify-between @xl:gap-6 @xl:p-5 @xl:pl-21 @xl:ticket-16"
    >
      <article>
        <DateStub session={session} />
        <div className="min-w-0 space-y-1">
          <h3 className="font-semibold text-zinc-900">{languageLabel(session.language)}</h3>
          <p className="text-sm text-zinc-600">
            <time dateTime={session.startsAt}>
              {formatLocalDate(session.date)} · {session.time}
            </time>{" "}
            <span className="whitespace-nowrap text-zinc-500">(heure locale)</span>
          </p>
          <p className="text-sm break-words text-zinc-600">{session.location}</p>
        </div>

        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 @xl:justify-end">
          <div className="grid min-w-32 gap-1.5">
            <SeatsBadge session={session} />
            <SeatsBar session={session} />
          </div>
          {action}
        </div>
      </article>
    </Card>
  );
}

/** The date as a ticket stub, filled in once booked. Decorative: the full date is next to it. */
function DateStub({ session }: { session: TestSession }) {
  return (
    <div
      aria-hidden="true"
      className={cx(
        "absolute inset-y-0 left-0 flex w-(--stub) flex-col items-center justify-center border-r border-dashed transition-colors duration-300",
        session.bookedByMe ? "border-card bg-primary text-primary-foreground" : "border-zinc-300 bg-muted",
      )}
    >
      <span className="font-mono text-xl leading-none font-semibold tabular-nums @xl:text-3xl">
        {session.date.slice(8)}
      </span>
      <span className="mt-1 text-xs tracking-wide opacity-70">{shortMonth(session.date)}</span>
    </div>
  );
}

/** The share of seats taken. Decorative: the badge above it says how many are left. */
function SeatsBar({ session }: { session: TestSession }) {
  const tone = session.isFull ? "bg-zinc-300" : session.seatsLeft <= 3 ? "bg-amber-500" : "bg-zinc-900";
  const offset = `${(-100 * session.seatsLeft) / session.capacity}%`;

  return (
    <div aria-hidden="true" className="h-1 overflow-hidden rounded-full bg-zinc-100">
      <div
        className={cx(
          "h-full translate-x-(--offset) rounded-full transition duration-300 starting:-translate-x-full",
          tone,
        )}
        style={{ "--offset": offset } as CSSProperties}
      />
    </div>
  );
}

export function SeatsBadge({ session }: { session: TestSession }) {
  const tone = session.isFull
    ? "bg-zinc-100 text-zinc-500"
    : session.seatsLeft <= 3
      ? "border-amber-200 bg-amber-50 text-amber-800"
      : "border-zinc-200 bg-transparent text-zinc-600";

  return (
    <Badge variant="secondary" className={cx("h-auto px-2.5 py-1 tabular-nums", tone)}>
      {seatsLabel(session)}
      {session.isFull ? null : <span className="sr-only"> sur {session.capacity}</span>}
    </Badge>
  );
}
