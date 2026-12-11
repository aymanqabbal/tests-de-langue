"use client";

import { useCurrentUser } from "@/features/auth/CurrentUserProvider";
import { isAdmin } from "@/lib/api/types";
import { formatLongDate } from "@/lib/utils/format-date";

export function AccountSummary() {
  const { user } = useCurrentUser();

  return (
    <p className="flex flex-wrap items-center gap-2 text-sm text-zinc-600">
      <span>Membre depuis le {formatLongDate(user.createdAt)}</span>
      {isAdmin(user) ? (
        <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-blue-800">
          Administrateur
        </span>
      ) : null}
    </p>
  );
}
