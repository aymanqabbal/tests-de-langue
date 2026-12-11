import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Administration",
};

export default function AdminPage() {
  return (
    <section className="space-y-2">
      <h1 className="text-2xl font-semibold tracking-tight">Administration</h1>
      <p className="text-zinc-600">La gestion des sessions d’examen s’affichera ici.</p>
    </section>
  );
}
