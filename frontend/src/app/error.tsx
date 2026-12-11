"use client";

import { Button } from "@/components/ui/Button";

/** Shown when a page fails to render, e.g. while the API is unreachable */
export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center gap-3 px-6 py-24">
      <h1 className="text-2xl font-semibold tracking-tight">Une erreur est survenue</h1>
      <p className="text-zinc-600">
        Le service est peut-être momentanément indisponible. Réessayez dans quelques instants.
      </p>
      <div>
        <Button onClick={reset}>Réessayer</Button>
      </div>
    </main>
  );
}
