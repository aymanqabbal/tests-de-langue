"use client";

import { ChevronDown, LogOut, UserRound } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { InitialsAvatar } from "@/components/ui/InitialsAvatar";
import * as authApi from "@/lib/api/endpoints/auth";
import { cx } from "@/lib/utils/cx";
import { hardNavigate } from "@/lib/utils/navigation";
import { useCurrentUser } from "./CurrentUserProvider";

/** The signed-in user: their account page and logout, behind their initials */
export function UserMenu() {
  const { user } = useCurrentUser();
  const onAccountPage = usePathname() === "/account";
  const [pending, setPending] = useState(false);

  async function handleLogout() {
    setPending(true);
    try {
      await authApi.logout();
    } catch {
      // Nothing more to do: the login page clears whatever session is left
    }
    hardNavigate("/login");
  }

  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger
        className={cx(
          "flex cursor-pointer items-center gap-2 rounded-full p-0.5 text-sm font-medium text-zinc-700 outline-none hover:bg-zinc-100 focus-visible:ring-3 focus-visible:ring-ring/50 md:pr-2",
          onAccountPage && "bg-blue-50 text-blue-800",
        )}
      >
        <InitialsAvatar name={user.name} />
        {/* Below md only the circle shows, so the header fits on one row */}
        <span className="max-w-32 truncate max-md:sr-only lg:max-w-48">{user.name}</span>
        <ChevronDown aria-hidden="true" className="size-4 text-zinc-500 max-md:hidden" />
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="w-48">
        <DropdownMenuItem asChild>
          <Link href="/account" aria-current={onAccountPage ? "page" : undefined}>
            <UserRound aria-hidden="true" />
            Mon compte
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          disabled={pending}
          onSelect={(event) => {
            // The menu stays open while signing out
            event.preventDefault();
            handleLogout();
          }}
        >
          <LogOut aria-hidden="true" />
          {pending ? "Déconnexion…" : "Se déconnecter"}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
