"use client";

import { LogOut } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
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
    // On phones only the icon shows, so the header fits on one row
    <Button variant="outline" onClick={handleLogout} disabled={pending} className="max-sm:size-9 max-sm:px-0">
      <LogOut aria-hidden="true" className="sm:hidden" />
      <span className="max-sm:sr-only">{pending ? "Déconnexion…" : "Se déconnecter"}</span>
    </Button>
  );
}
