import type { Metadata } from "next";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { SessionReservations } from "@/features/admin/SessionReservations";

export const metadata: Metadata = {
  title: "Réservations de la session",
};

export default async function SessionReservationsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="space-y-1">
        <Button asChild variant="link" className="h-auto p-0">
          <Link href="/admin/sessions">← Sessions</Link>
        </Button>
        <h1 className="text-2xl font-semibold tracking-tight">Réservations</h1>
      </div>

      <SessionReservations id={id} />
    </div>
  );
}
