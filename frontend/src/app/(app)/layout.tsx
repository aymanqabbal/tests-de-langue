import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { AppHeader } from "@/components/layout/AppHeader";
import { CurrentUserProvider } from "@/features/auth/CurrentUserProvider";
import { getCurrentUser } from "@/lib/server/current-user";

/** Shell of the signed-in pages: the route guard already checked the cookie */
export default async function AppLayout({ children }: { children: ReactNode }) {
  const user = await getCurrentUser();
  // The token looked valid, but the API refused it (revoked, user deleted...)
  if (!user) {
    redirect("/login?expired=1");
  }

  return (
    <CurrentUserProvider user={user}>
      <AppHeader />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8">{children}</main>
    </CurrentUserProvider>
  );
}
