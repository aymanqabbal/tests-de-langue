"use client";

import { Badge } from "@/components/ui/badge";
import { useCurrentUser } from "@/features/auth/CurrentUserProvider";
import { isAdmin } from "@/lib/api/types";
import { formatLongDate } from "@/lib/utils/format-date";

export function AccountSummary() {
  const { user } = useCurrentUser();

  return (
    <p className="flex flex-wrap items-center gap-2 text-sm text-zinc-600">
      <span>Membre depuis le {formatLongDate(user.createdAt)}</span>
      {isAdmin(user) ? (
        <Badge variant="secondary" className="bg-blue-50 text-blue-800">
          Administrateur
        </Badge>
      ) : null}
    </p>
  );
}
