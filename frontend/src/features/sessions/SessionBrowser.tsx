"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { ComponentProps, ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Pagination } from "@/components/ui/Pagination";
import { RetryAlert } from "@/components/ui/RetryAlert";
import { Skeleton } from "@/components/ui/skeleton";
import { useApiQuery } from "@/hooks/useApiQuery";
import { listSessions, type SessionListParams } from "@/lib/api/endpoints/sessions";
import { errorMessage } from "@/lib/api/error-messages";
import { cx } from "@/lib/utils/cx";
import { filtersToSearch, hasActiveFilters, parseSessionFilters, type SessionFilters } from "./filters";
import { sessionCountLabel } from "./format";
import { BookingButton } from "./BookingButton";
import { SessionCard } from "./SessionCard";
import { SessionFiltersForm } from "./SessionFiltersForm";

export const PAGE_SIZE = 10;

type SessionBrowserProps = Pick<ComponentProps<typeof BookingButton>, "onBook" | "onCancel"> & {
  /** Changes after a booking or a cancellation: the list is loaded again */
  version: number;
};

/** Upcoming sessions with their filters and pagination, all kept in the URL */
export function SessionBrowser({ version, onBook, onCancel }: SessionBrowserProps) {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();
  const filters = parseSessionFilters(searchParams);
  const { data, error, isFetching, refetch } = useApiQuery(
    ({ query }: { query: SessionListParams; version: number }, signal) => listSessions(query, signal),
    {
      query: {
        page: filters.page,
        limit: PAGE_SIZE,
        language: filters.language,
        from: filters.from,
        to: filters.to,
        available: filters.available,
      },
      version,
    },
  );

  const hrefFor = (next: SessionFilters) => `${pathname}${filtersToSearch(next)}`;
  // A new filter starts again from the first page
  const applyFilters = (next: Omit<SessionFilters, "page">) =>
    router.replace(hrefFor({ ...next, page: 1 }), { scroll: false });
  const clearFilters = () => applyFilters({ available: false });

  let content: ReactNode;
  if (error) {
    content = <RetryAlert message={errorMessage(error)} onRetry={refetch} />;
  } else if (!data) {
    content = <SessionListSkeleton />;
  } else if (data.items.length > 0) {
    content = (
      <div className="animate-in space-y-6 duration-300 fade-in-0 slide-in-from-bottom-2">
        <ul aria-busy={isFetching} className={cx("space-y-3 transition-opacity", isFetching && "opacity-60")}>
          {data.items.map((session) => (
            <li key={session.id}>
              <SessionCard
                session={session}
                action={<BookingButton session={session} disabled={isFetching} onBook={onBook} onCancel={onCancel} />}
              />
            </li>
          ))}
        </ul>
        <Pagination
          page={filters.page}
          totalPages={data.pagination.totalPages}
          hrefFor={(page) => hrefFor({ ...filters, page })}
        />
      </div>
    );
  } else if (filters.page > data.pagination.totalPages && data.pagination.totalPages > 0) {
    // An old link, or sessions that started since the page was opened
    content = (
      <EmptyState title="Cette page n’existe plus.">
        <Button asChild variant="link">
          <Link href={hrefFor({ ...filters, page: data.pagination.totalPages })}>Aller à la dernière page</Link>
        </Button>
      </EmptyState>
    );
  } else if (hasActiveFilters(filters)) {
    content = (
      <EmptyState title="Aucune session ne correspond à ces critères.">
        <Button variant="outline" onClick={clearFilters}>
          Effacer les filtres
        </Button>
      </EmptyState>
    );
  } else {
    content = (
      <EmptyState title="Aucune session à venir pour le moment.">
        <p className="text-sm text-zinc-600">De nouvelles sessions sont ajoutées régulièrement.</p>
      </EmptyState>
    );
  }

  return (
    <div className="@container space-y-4">
      <SessionFiltersForm filters={filters} onChange={applyFilters} />

      <div className="flex min-h-6 flex-wrap items-center justify-between gap-x-4 gap-y-1 text-sm">
        <p aria-live="polite" className="text-zinc-500 tabular-nums">
          {data && !error ? sessionCountLabel(data.pagination.totalItems) : null}
        </p>
        {/* The empty list has its own button */}
        {hasActiveFilters(filters) && !(data && data.items.length === 0) ? (
          <Button variant="link" className="h-auto p-0" onClick={clearFilters}>
            Effacer les filtres
          </Button>
        ) : null}
      </div>

      {content}
    </div>
  );
}

export function SessionListSkeleton() {
  return (
    <div role="status">
      <span className="sr-only">Chargement des sessions…</span>
      <ul aria-hidden="true" className="space-y-3">
        {[0, 1, 2].map((index) => (
          <li key={index}>
            <Card className="gap-2 p-4 @lg:p-5">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-3 w-64 max-w-full" />
              <Skeleton className="h-3 w-40" />
            </Card>
          </li>
        ))}
      </ul>
    </div>
  );
}
