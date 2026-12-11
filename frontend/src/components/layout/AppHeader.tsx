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

  // Small screens: logo and logout on the first row, the links on a second one
  return (
    <header className="border-b border-zinc-200 bg-white">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-8 gap-y-2 px-4 py-3 sm:px-6">
        <Link href="/reservations" className="text-sm font-semibold tracking-wide text-blue-700 uppercase">
          Tests de langue
        </Link>

        <nav
          aria-label="Navigation principale"
          className="order-last -mx-2 flex w-[calc(100%+1rem)] gap-1 overflow-x-auto sm:order-none sm:mx-0 sm:w-auto"
        >
          {links.map(({ href, label }) => {
            const active = pathname === href || pathname.startsWith(`${href}/`);

            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
                className={cx(
                  "rounded-md px-2 py-2 text-sm font-medium whitespace-nowrap sm:px-3",
                  active ? "bg-blue-50 text-blue-800" : "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900",
                )}
              >
                {label}
              </Link>
            );
          })}
        </nav>

        <div className="ml-auto flex min-w-0 items-center gap-3">
          <span className="hidden max-w-48 truncate text-sm text-zinc-600 lg:block">{user.name}</span>
          <LogoutButton />
        </div>
      </div>
    </header>
  );
}
