import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import type { TestSession } from "@/lib/api/types";
import { cx } from "@/lib/utils/cx";
import { formatLocalDate, seatsLabel } from "./format";
import { languageLabel } from "./languages";

/** Lays itself out from the width of the closest @container */
export function SessionCard({ session }: { session: TestSession }) {
  return (
    <Card asChild className="gap-3 p-4 @lg:flex-row @lg:items-center @lg:justify-between @lg:gap-6 @lg:p-5">
      <article>
      <div className="min-w-0 space-y-1">
        <h3 className="font-semibold text-zinc-900">{languageLabel(session.language)}</h3>
        <p className="text-sm text-zinc-700">
          <time dateTime={session.startsAt}>
            {formatLocalDate(session.date)} · {session.time}
          </time>{" "}
          <span className="whitespace-nowrap text-zinc-500">(heure locale)</span>
        </p>
        <p className="text-sm break-words text-zinc-600">{session.location}</p>
      </div>

      <div className="flex shrink-0 items-center @lg:justify-end">
        <SeatsBadge session={session} />
      </div>
      </article>
    </Card>
  );
}

export function SeatsBadge({ session }: { session: TestSession }) {
  const tone = session.isFull
    ? "bg-zinc-100 text-zinc-600"
    : session.seatsLeft <= 3
      ? "border-amber-200 bg-amber-50 text-amber-800"
      : "border-green-200 bg-green-50 text-green-800";

  return (
    <Badge variant="secondary" className={cx("h-auto px-2.5 py-1", tone)}>
      {seatsLabel(session)}
      {session.isFull ? null : <span className="sr-only"> sur {session.capacity}</span>}
    </Badge>
  );
}
