import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/components/layout/Logo";
import { Card } from "@/components/ui/card";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <main className="flex flex-1 items-center justify-center bg-radial from-white to-zinc-100 to-70% px-4 py-12">
      <div className="w-full max-w-sm sm:max-w-md">
        <Link href="/" className="mx-auto mb-6 block w-fit rounded-md">
          <Logo />
        </Link>
        <Card className="relative block p-6 sm:ticket-16 sm:p-8 sm:pl-24">
          {/* The stub of the ticket, with its barcode */}
          <div
            aria-hidden="true"
            className="absolute inset-y-0 left-0 w-(--stub) border-r border-dashed border-zinc-300 bg-muted px-6 py-8 max-sm:hidden"
          >
            <div className="h-full bg-zinc-800 bg-[repeating-linear-gradient(var(--muted)_0_2px,transparent_0_5px,var(--muted)_0_9px,transparent_0_11px,var(--muted)_0_12px,transparent_0_16px)]" />
          </div>
          {children}
        </Card>
      </div>
    </main>
  );
}
