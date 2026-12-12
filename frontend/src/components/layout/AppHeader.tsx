"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCurrentUser } from "@/features/auth/CurrentUserProvider";
import { UserMenu } from "@/features/auth/UserMenu";
import { isAdmin } from "@/lib/api/types";
import { cx } from "@/lib/utils/cx";
import { Logo } from "./Logo";

export function AppHeader() {
  const { user } = useCurrentUser();
  const pathname = usePathname();

  const links = [{ href: "/reservations", label: "Réservations" }];
  if (isAdmin(user)) {
    links.push({ href: "/admin", label: "Administration" });
  }

  // Always a single row: below md the logo goes without its name
  return (
    <header className="sticky top-0 z-30 border-b border-zinc-200/70 bg-zinc-50/80 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center gap-x-2 px-4 py-3 sm:px-6 md:gap-x-8">
        <Link href="/reservations" className="shrink-0 rounded-md">
          <Logo nameClassName="max-md:sr-only" />
        </Link>

        <nav aria-label="Navigation principale" className="flex min-w-0 gap-1 overflow-x-auto">
          {links.map(({ href, label }) => {
            const active = pathname === href || pathname.startsWith(`${href}/`);

            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
                className={cx(
                  "rounded-md px-2 py-2 text-[0.8125rem] font-medium whitespace-nowrap transition-colors duration-150 ease-out outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-50 sm:text-sm md:px-3",
                  active ? "bg-zinc-900 text-white" : "text-zinc-600 hover:bg-zinc-200/60 hover:text-zinc-900",
                )}
              >
                {label}
              </Link>
            );
          })}
        </nav>

        <div className="ml-auto shrink-0">
          <UserMenu />
        </div>
      </div>
    </header>
  );
}
