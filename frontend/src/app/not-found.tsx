import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center gap-3 px-6 py-24">
      <p className="text-sm font-semibold text-blue-700">Erreur 404</p>
      <h1 className="text-2xl font-semibold tracking-tight">Page introuvable</h1>
      <p className="text-zinc-600">La page que vous cherchez n’existe pas ou a été déplacée.</p>
      <Link href="/" className="font-medium text-blue-700 hover:underline">
        Retour à l’accueil
      </Link>
    </main>
  );
}
