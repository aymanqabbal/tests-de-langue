"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { ReactNode } from "react";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Pagination } from "@/components/ui/Pagination";
import { useApiQuery } from "@/hooks/useApiQuery";
import { listSessions } from "@/lib/api/endpoints/sessions";
import { errorMessage } from "@/lib/api/error-messages";
import { cx } from "@/lib/utils/cx";
import { filtersToSearch, hasActiveFilters, parseSessionFilters, type SessionFilters } from "./filters";
import { sessionCountLabel } from "./format";
import { SessionCard } from "./SessionCard";
import { SessionFiltersForm } from "./SessionFiltersForm";

export const PAGE_SIZE = 10;

/** Upcoming sessions with their filters and pagination, all kept in the URL */
export function SessionBrowser() {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();
  const filters = parseSessionFilters(searchParams);
  const { data, error, isFetching, refetch } = useApiQuery(listSessions, {
    page: filters.page,
    limit: PAGE_SIZE,
    language: filters.language,
    from: filters.from,
    to: filters.to,
    available: filters.available,
  });

  const hrefFor = (next: SessionFilters) => `${pathname}${filtersToSearch(next)}`;
  // A new filter starts again from the first page
  const applyFilters = (next: Omit<SessionFilters, "page">) =>
    router.replace(hrefFor({ ...next, page: 1 }), { scroll: false });
  const clearFilters = () => applyFilters({ available: false });

  let content: ReactNode;
  if (error) {
    content = (
      <Alert>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span>{errorMessage(error)}</span>
          <Button variant="secondary" onClick={refetch}>
            Réessayer
          </Button>
        </div>
      </Alert>
    );
  } else if (!data) {
    content = <SessionListSkeleton />;
  } else if (data.items.length > 0) {
    content = (
      <div className="space-y-6">
        <ul aria-busy={isFetching} className={cx("space-y-3 transition-opacity", isFetching && "opacity-60")}>
          {data.items.map((session) => (
            <li key={session.id}>
              <SessionCard session={session} />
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
        <Link
          href={hrefFor({ ...filters, page: data.pagination.totalPages })}
          className="font-medium text-blue-700 hover:underline"
        >
          Aller à la dernière page
        </Link>
      </EmptyState>
    );
  } else if (hasActiveFilters(filters)) {
    content = (
      <EmptyState title="Aucune session ne correspond à ces critères.">
        <Button variant="secondary" onClick={clearFilters}>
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
        <p aria-live="polite" className="text-zinc-600">
          {data && !error ? sessionCountLabel(data.pagination.totalItems) : null}
        </p>
        {/* The empty list has its own button */}
        {hasActiveFilters(filters) && !(data && data.items.length === 0) ? (
          <button type="button" onClick={clearFilters} className="font-medium text-blue-700 hover:underline">
            Effacer les filtres
          </button>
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
          <li key={index} className="animate-pulse space-y-2 rounded-xl border border-zinc-200 bg-white p-4 @lg:p-5">
            <div className="h-4 w-24 rounded bg-zinc-200" />
            <div className="h-3 w-64 max-w-full rounded bg-zinc-100" />
            <div className="h-3 w-40 rounded bg-zinc-100" />
          </li>
        ))}
      </ul>
    </div>
  );
}

function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-zinc-300 bg-white px-4 py-10 text-center">
      <p className="font-medium text-zinc-800">{title}</p>
      {children}
    </div>
  );
}
