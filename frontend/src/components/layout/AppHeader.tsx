"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCurrentUser } from "@/features/auth/CurrentUserProvider";
import { LogoutButton } from "@/features/auth/LogoutButton";
import { isAdmin } from "@/lib/api/types";
import { cx } from "@/lib/utils/cx";

export function AppHeader() {
  const { user } = useCurrentUser();
  const pathname = usePathname();

  const links = [
    { href: "/reservations", label: "Réservations" },
    { href: "/account", label: "Mon compte" },
  ];
  if (isAdmin(user)) {
    links.push({ href: "/admin", label: "Administration" });
  }

  // Always a single row: below md there is no room for the logo too
  return (
    <header className="sticky top-0 z-30 border-b border-zinc-200 bg-white">
      <div className="mx-auto flex max-w-6xl items-center gap-x-2 py-3 pr-4 pl-2 sm:px-6 md:gap-x-8">
        <Link href="/reservations" className="hidden text-sm font-semibold tracking-wide text-blue-700 uppercase md:block">
          Tests de langue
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
                  "rounded-md px-2 py-2 text-[0.8125rem] font-medium whitespace-nowrap sm:text-sm md:px-3",
                  active ? "bg-blue-50 text-blue-800" : "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900",
                )}
              >
                {label}
              </Link>
            );
          })}
        </nav>

        <div className="ml-auto flex shrink-0 items-center gap-3">
          <span className="hidden max-w-48 truncate text-sm text-zinc-600 lg:block">{user.name}</span>
          <LogoutButton />
        </div>
      </div>
    </header>
  );
}
