import Link from "next/link";
import { Logo } from "@/components/layout/Logo";
import { buttonVariants } from "@/components/ui/button";

/** Landing page for signed-out visitors (the route guard redirects the others) */
export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center gap-5 px-6 py-24">
      <Logo />
      <h1 className="mt-6 text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
        Réservez votre session d’examen
      </h1>
      <p className="text-pretty text-zinc-600 sm:text-lg">
        Consultez les sessions disponibles, réservez votre place et retrouvez toutes vos réservations au même endroit.
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <Link href="/login" className={buttonVariants()}>
          Se connecter
        </Link>
        <Link href="/register" className={buttonVariants({ variant: "outline" })}>
          Créer un compte
        </Link>
      </div>
    </main>
  );
}
