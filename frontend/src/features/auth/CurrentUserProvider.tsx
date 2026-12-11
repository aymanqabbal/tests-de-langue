"use client";

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { onSessionExpired } from "@/lib/api/http";
import type { User } from "@/lib/api/types";
import { hardNavigate } from "@/lib/utils/navigation";

type CurrentUserContextValue = {
  user: User;
  setUser: (user: User) => void;
};

const CurrentUserContext = createContext<CurrentUserContextValue | null>(null);

type CurrentUserProviderProps = {
  /** Loaded on the server by the (app) layout */
  user: User;
  children: ReactNode;
};

export function CurrentUserProvider({ user: initialUser, children }: CurrentUserProviderProps) {
  const [user, setUser] = useState(initialUser);

  // The API refused the session during an API call: back to the login page
  useEffect(
    () =>
      onSessionExpired(() => {
        const next = `${window.location.pathname}${window.location.search}`;
        hardNavigate(`/login?expired=1&next=${encodeURIComponent(next)}`);
      }),
    [],
  );

  const value = useMemo(() => ({ user, setUser }), [user]);

  return <CurrentUserContext value={value}>{children}</CurrentUserContext>;
}

export function useCurrentUser(): CurrentUserContextValue {
  const context = useContext(CurrentUserContext);
  if (!context) {
    throw new Error("useCurrentUser() must be used inside <CurrentUserProvider>.");
  }

  return context;
}
