import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Button } from "@/components/ui/button";
import { AdminSessionList } from "@/features/admin/AdminSessionList";
import { SessionListSkeleton } from "@/features/sessions/SessionBrowser";

export const metadata: Metadata = {
  title: "Gestion des sessions",
};

export default function AdminSessionsPage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">Gestion des sessions</h1>
          <p className="text-zinc-600">Créez, modifiez ou supprimez les sessions de test.</p>
        </div>
        <Button asChild>
          <Link href="/admin/sessions/new">Nouvelle session</Link>
        </Button>
      </div>

      {/* useSearchParams() needs a boundary */}
      <Suspense fallback={<SessionListSkeleton />}>
        <AdminSessionList />
      </Suspense>
    </div>
  );
}
