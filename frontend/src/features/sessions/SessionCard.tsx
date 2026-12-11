import type { TestSession } from "@/lib/api/types";
import { cx } from "@/lib/utils/cx";
import { formatLocalDate, seatsLabel } from "./format";
import { languageLabel } from "./languages";

/** Lays itself out from the width of the closest @container */
export function SessionCard({ session }: { session: TestSession }) {
  return (
    <article className="flex flex-col gap-3 rounded-xl border border-zinc-200 bg-white p-4 shadow-xs @lg:flex-row @lg:items-center @lg:justify-between @lg:gap-6 @lg:p-5">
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
  );
}

function SeatsBadge({ session }: { session: TestSession }) {
  const tone = session.isFull
    ? "bg-zinc-100 text-zinc-600"
    : session.seatsLeft <= 3
      ? "bg-amber-50 text-amber-800 ring-amber-200"
      : "bg-green-50 text-green-800 ring-green-200";

  return (
    <span className={cx("inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-transparent ring-inset", tone)}>
      {seatsLabel(session)}
      {session.isFull ? null : <span className="sr-only"> sur {session.capacity}</span>}
    </span>
  );
}
