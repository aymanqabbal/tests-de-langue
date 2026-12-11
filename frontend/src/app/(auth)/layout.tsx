import Link from "next/link";
import type { ReactNode } from "react";
import { Card } from "@/components/ui/card";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <main className="flex flex-1 items-center justify-center px-4 py-12">
      <div className="w-full max-w-sm">
        <Link
          href="/"
          className="mb-6 block text-center text-sm font-semibold uppercase tracking-wide text-blue-700"
        >
          Tests de langue
        </Link>
        <Card className="block p-6 sm:p-8">{children}</Card>
      </div>
    </main>
  );
}
