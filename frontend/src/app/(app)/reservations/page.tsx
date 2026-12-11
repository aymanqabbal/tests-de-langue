import type { Metadata } from "next";
import { getCurrentUser } from "@/lib/server/current-user";

export const metadata: Metadata = {
  title: "Réservations",
};

export default async function ReservationsPage() {
  const user = await getCurrentUser();

  return (
    <section className="space-y-2">
      <h1 className="text-2xl font-semibold tracking-tight">Bonjour {user?.name}</h1>
      <p className="text-zinc-600">Les sessions disponibles et vos réservations s’afficheront ici.</p>
    </section>
  );
}
