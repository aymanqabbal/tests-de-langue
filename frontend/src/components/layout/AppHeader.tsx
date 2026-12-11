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

  return (
    <header className="border-b border-zinc-200 bg-white">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-8 gap-y-3 px-4 py-3 sm:px-6">
        <Link href="/reservations" className="text-sm font-semibold uppercase tracking-wide text-blue-700">
          Tests de langue
        </Link>

        <nav aria-label="Navigation principale" className="flex gap-1">
          {links.map(({ href, label }) => {
            const active = pathname === href || pathname.startsWith(`${href}/`);

            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
                className={cx(
                  "rounded-md px-3 py-2 text-sm font-medium",
                  active ? "bg-blue-50 text-blue-800" : "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900",
                )}
              >
                {label}
              </Link>
            );
          })}
        </nav>

        <div className="ml-auto flex items-center gap-3">
          <span className="text-sm text-zinc-600">{user.name}</span>
          <LogoutButton />
        </div>
      </div>
    </header>
  );
}
