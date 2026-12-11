import type { Metadata } from "next";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { CreateSession } from "@/features/admin/CreateSession";

export const metadata: Metadata = {
  title: "Nouvelle session",
};

export default function NewSessionPage() {
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="space-y-1">
        <Button asChild variant="link" className="h-auto p-0">
          <Link href="/admin/sessions">← Sessions</Link>
        </Button>
        <h1 className="text-2xl font-semibold tracking-tight">Nouvelle session</h1>
      </div>

      <Card asChild className="block p-4 sm:p-6">
        <section>
          <CreateSession />
        </section>
      </Card>
    </div>
  );
}
