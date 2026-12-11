import Link from "next/link";

/** Landing page for signed-out visitors (the route guard redirects the others) */
export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center gap-4 px-6 py-24">
      <p className="text-sm font-semibold uppercase tracking-wide text-blue-700">Tests de langue</p>
      <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Réservez votre session d’examen</h1>
      <p className="text-lg text-zinc-600">
        Consultez les sessions disponibles, réservez votre place et retrouvez toutes vos réservations au même
        endroit.
      </p>
      <div className="mt-4 flex flex-wrap gap-3">
        <Link
          href="/login"
          className="rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-800"
        >
          Se connecter
        </Link>
        <Link
          href="/register"
          className="rounded-lg border border-zinc-300 bg-white px-5 py-2.5 text-sm font-medium text-zinc-800 hover:bg-zinc-50"
        >
          Créer un compte
        </Link>
      </div>
    </main>
  );
}
