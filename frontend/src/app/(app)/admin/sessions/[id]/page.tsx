import type { Metadata } from "next";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EditSession } from "@/features/admin/EditSession";

export const metadata: Metadata = {
  title: "Modifier la session",
};

export default async function EditSessionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="space-y-1">
        <Button asChild variant="link" className="h-auto p-0">
          <Link href="/admin/sessions">← Sessions</Link>
        </Button>
        <h1 className="text-2xl font-semibold tracking-tight">Modifier la session</h1>
      </div>

      <Card asChild className="block p-4 sm:p-6">
        <section>
          {/* An unknown or malformed id is a 404 from the API */}
          <EditSession id={id} />
        </section>
      </Card>
    </div>
  );
}
