import type { Metadata } from "next";
import { Suspense } from "react";
import { CurrentUserName } from "@/features/auth/CurrentUserName";
import { ReservationsBoard } from "@/features/reservations/ReservationsBoard";
import { SessionListSkeleton } from "@/features/sessions/SessionBrowser";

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

      {/* useSearchParams() needs a boundary */}
      <Suspense fallback={<SessionListSkeleton />}>
        <ReservationsBoard />
      </Suspense>
    </div>
  );
}
