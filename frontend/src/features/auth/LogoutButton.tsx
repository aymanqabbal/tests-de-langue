"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import * as authApi from "@/lib/api/endpoints/auth";
import { hardNavigate } from "@/lib/utils/navigation";

export function LogoutButton() {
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
    <Button variant="secondary" onClick={handleLogout} disabled={pending}>
      {pending ? "Déconnexion…" : "Se déconnecter"}
    </Button>
  );
}
