"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useEffectEvent, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Pagination } from "@/components/ui/Pagination";
import { RetryAlert } from "@/components/ui/RetryAlert";
import { Toast } from "@/components/ui/Toast";
import { SessionListSkeleton } from "@/features/sessions/SessionBrowser";
import { filtersToSearch, hasActiveFilters, parseSessionFilters } from "@/features/sessions/filters";
import { SessionFiltersForm } from "@/features/sessions/SessionFiltersForm";
import { sessionCountLabel } from "@/features/sessions/format";
import { useApiQuery } from "@/hooks/useApiQuery";
import { listAdminSessions, type SessionPeriod } from "@/lib/api/endpoints/admin-sessions";
import { errorMessage } from "@/lib/api/error-messages";
import type { Language, TestSession } from "@/lib/api/types";
import { cx } from "@/lib/utils/cx";
import { AdminSessionRow } from "./AdminSessionRow";
import { DeleteSessionDialog } from "./DeleteSessionDialog";

export const PAGE_SIZE = 10;

const PERIODS: { value: SessionPeriod; label: string }[] = [
  { value: "upcoming", label: "À venir" },
  { value: "past", label: "Passées" },
];

/** Messages for the `notice` the form pages add to the URL after saving */
const NOTICES: Record<string, string> = {
  created: "La session a été créée.",
  updated: "La session a été modifiée.",
};

type Filters = { language?: Language; from?: string; to?: string };

type ListParams = Filters & { period: SessionPeriod; page: number };

export function parseListParams(searchParams: URLSearchParams): ListParams {
  const { page, language, from, to } = parseSessionFilters(searchParams);

  return { period: searchParams.get("period") === "past" ? "past" : "upcoming", page, language, from, to };
}

function listHref(pathname: string, { period, ...filters }: ListParams): string {
  const query = [period === "past" ? "period=past" : "", filtersToSearch({ ...filters, available: false }).slice(1)]
    .filter(Boolean)
    .join("&");

  return query ? `${pathname}?${query}` : pathname;
}

/** Every session, upcoming or past, with the actions an admin can take */
export function AdminSessionList() {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();
  const params = parseListParams(searchParams);
  const { data, error, isFetching, refetch } = useApiQuery(listAdminSessions, { ...params, limit: PAGE_SIZE });
  const [toDelete, setToDelete] = useState<TestSession | null>(null);
  // Sessions that have started can't be edited any more
  const editable = params.period === "upcoming";
  // Shown until the admin moves to another page of the list
  const [notice, setNotice] = useState(() => {
    const text = NOTICES[searchParams.get("notice") ?? ""];
    return text ? { text, href: listHref(pathname, params) } : null;
  });

  const currentHref = listHref(pathname, params);
  const noticeInUrl = searchParams.has("notice");
  // Read once: a reload must not show it again
  const dropNoticeFromUrl = useEffectEvent(() => router.replace(currentHref, { scroll: false }));
  useEffect(() => {
    if (noticeInUrl) {
      dropNoticeFromUrl();
    }
  }, [noticeInUrl]);

  const shownNotice = notice?.href === currentHref ? notice.text : null;

  const filtered = hasActiveFilters({ ...params, available: false });
  // A new filter starts again from the first page
  const applyFilters = ({ language, from, to }: Filters) =>
    router.replace(listHref(pathname, { period: params.period, page: 1, language, from, to }), { scroll: false });
  const clearFilters = () => applyFilters({});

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
              <AdminSessionRow session={session} editable={editable} onDelete={setToDelete} />
            </li>
          ))}
        </ul>
        <Pagination
          page={params.page}
          totalPages={data.pagination.totalPages}
          hrefFor={(page) => listHref(pathname, { ...params, page })}
        />
      </div>
    );
  } else if (params.page > data.pagination.totalPages && data.pagination.totalPages > 0) {
    content = (
      <EmptyState title="Cette page n’existe plus.">
        <Button asChild variant="link">
          <Link href={listHref(pathname, { ...params, page: data.pagination.totalPages })}>
            Aller à la dernière page
          </Link>
        </Button>
      </EmptyState>
    );
  } else if (filtered) {
    content = (
      <EmptyState title="Aucune session ne correspond à ces critères.">
        <Button variant="outline" onClick={clearFilters}>
          Effacer les filtres
        </Button>
      </EmptyState>
    );
  } else {
    content = (
      <EmptyState title={params.period === "past" ? "Aucune session passée." : "Aucune session à venir."}>
        {params.period === "upcoming" ? (
          <Button asChild variant="link">
            <Link href="/admin/sessions/new">Créer une session</Link>
          </Button>
        ) : null}
      </EmptyState>
    );
  }

  return (
    <div className="@container space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <nav aria-label="Période" className="flex gap-1 rounded-lg bg-zinc-100 p-1">
          {PERIODS.map(({ value, label }) => (
            <Button key={value} asChild size="sm" variant={params.period === value ? "outline" : "ghost"}>
              <Link
                href={listHref(pathname, { ...params, period: value, page: 1 })}
                aria-current={params.period === value ? "page" : undefined}
              >
                {label}
              </Link>
            </Button>
          ))}
        </nav>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
          <p aria-live="polite" className="text-zinc-600">
            {data && !error ? sessionCountLabel(data.pagination.totalItems) : null}
          </p>
          {/* The empty list has its own button */}
          {filtered && !(data && data.items.length === 0) ? (
            <Button variant="link" className="h-auto p-0" onClick={clearFilters}>
              Effacer les filtres
            </Button>
          ) : null}
        </div>
      </div>

      <SessionFiltersForm filters={{ ...params, available: false }} onChange={applyFilters} showAvailable={false} />

      <Toast message={shownNotice ? { variant: "success", text: shownNotice } : null} onClose={() => setNotice(null)} />

      {content}

      {toDelete ? (
        <DeleteSessionDialog
          session={toDelete}
          editable={editable}
          onClose={() => setToDelete(null)}
          onConflict={refetch}
          onDeleted={() => {
            setToDelete(null);
            setNotice({ text: "La session a été supprimée.", href: currentHref });
            refetch();
          }}
        />
      ) : null}
    </div>
  );
}
