import type { Metadata } from "next";
import { Suspense } from "react";
import { CurrentUserName } from "@/features/auth/CurrentUserName";
import { SessionBrowser, SessionListSkeleton } from "@/features/sessions/SessionBrowser";

export const metadata: Metadata = {
  title: "Réservations",
};

export default function ReservationsPage() {
  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Réservations</h1>
        <p className="text-zinc-600">
          Bonjour <CurrentUserName />, choisissez une session de test de langue.
        </p>
      </div>

      <section aria-labelledby="sessions-title" className="space-y-4">
        <h2 id="sessions-title" className="text-lg font-semibold">
          Sessions à venir
        </h2>
        {/* useSearchParams() needs a boundary */}
        <Suspense fallback={<SessionListSkeleton />}>
          <SessionBrowser />
        </Suspense>
      </section>
    </div>
  );
}
