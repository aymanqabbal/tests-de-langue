import Link from "next/link";
import type { ReactNode } from "react";
import { Button } from "./button";

type PaginationProps = {
  page: number;
  totalPages: number;
  /** URL of a page */
  hrefFor: (page: number) => string;
};

/**
 * Page links: the full list when there is room, "Page 2 sur 7" between
 * previous and next otherwise. Hidden when there is a single page.
 */
export function Pagination({ page, totalPages, hrefFor }: PaginationProps) {
  if (totalPages <= 1) {
    return null;
  }

  return (
    <nav aria-label="Pagination" className="@container">
      <div className="flex items-center justify-between gap-3">
        <PageLink href={page > 1 ? hrefFor(Math.min(page - 1, totalPages)) : null}>
          <span aria-hidden="true">←</span> Précédent
        </PageLink>

        <p className="text-sm text-zinc-600 @lg:hidden">
          Page {Math.min(page, totalPages)} sur {totalPages}
        </p>

        <ul className="hidden items-center gap-1 @lg:flex">
          {pageItems(page, totalPages).map((item, index) =>
            item === "gap" ? (
              <li key={`gap-${index}`} aria-hidden="true" className="px-2 text-sm text-zinc-400">
                …
              </li>
            ) : (
              <li key={item}>
                <Button asChild size="icon-lg" variant={item === page ? "default" : "ghost"}>
                  <Link
                    href={hrefFor(item)}
                    aria-label={`Page ${item}`}
                    aria-current={item === page ? "page" : undefined}
                  >
                    {item}
                  </Link>
                </Button>
              </li>
            ),
          )}
        </ul>

        <PageLink href={page < totalPages ? hrefFor(page + 1) : null}>
          Suivant <span aria-hidden="true">→</span>
        </PageLink>
      </div>
    </nav>
  );
}

/**
 * Every page when there are 7 or fewer. Beyond that, always 7 entries: the
 * first, the last and those around the current one, with "gap" for the hidden ones.
 */
export function pageItems(page: number, totalPages: number): (number | "gap")[] {
  if (totalPages <= 7) {
    return range(1, totalPages);
  }
  // Near an end, one run of pages takes the place of the second gap
  if (page <= 4) {
    return [...range(1, 5), "gap", totalPages];
  }
  if (page >= totalPages - 3) {
    return [1, "gap", ...range(totalPages - 4, totalPages)];
  }

  return [1, "gap", ...range(page - 1, page + 1), "gap", totalPages];
}

function range(from: number, to: number): number[] {
  return Array.from({ length: to - from + 1 }, (_, index) => from + index);
}

function PageLink({ href, children }: { href: string | null; children: ReactNode }) {
  if (!href) {
    return (
      <Button asChild variant="outline" className="px-3 text-zinc-400 hover:text-zinc-400 pointer-events-none">
        <span aria-disabled="true">{children}</span>
      </Button>
    );
  }

  return (
    <Button asChild variant="outline" className="px-3">
      <Link href={href}>{children}</Link>
    </Button>
  );
}
