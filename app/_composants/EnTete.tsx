
// En-tête commun à toutes les pages : nom du site et connexion (Clerk).
// Les boutons de connexion sont déplacés ici, en français.

import Link from "next/link";
import { Suspense } from "react";
import { Show, SignInButton, SignUpButton, UserButton } from "@clerk/nextjs";
import { utilisateurCourant } from "@/lib/acces";

/** Lien « Administration » : affiché seulement si l'utilisateur connecté est ADMIN. */
async function LienAdmin() {
  const user = await utilisateurCourant();
  if (user?.role !== "ADMIN") return null;

  return (
    <Link
      href="/admin/commandes"
      className="rounded-lg px-3 py-2 text-sm font-medium text-teal-800 transition-colors hover:bg-teal-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
    >
      Administration
    </Link>
  );
}

export function EnTete() {
  return (
    <header className="sticky top-0 z-50 border-b border-teal-100 bg-white/95 shadow-sm backdrop-blur">
      <nav
        className="mx-auto flex min-h-18 max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6"
        aria-label="Navigation principale"
      >
        <Link
          href="/"
          className="text-xl font-bold tracking-tight text-teal-800 transition-colors hover:text-teal-700 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-700"
        >
          MedoraSupply
        </Link>

        <div className="flex flex-wrap items-center justify-end gap-1 sm:gap-2">
          {/* L'état de connexion est dynamique : avec cacheComponents, il doit être dans un <Suspense>. */}
          <Suspense>
            <Show when="signed-out">
              <SignInButton>
                <button
                  type="button"
                  className="rounded-lg px-3 py-2 text-sm font-semibold text-teal-800 transition-colors hover:bg-teal-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
                >
                  Se connecter
                </button>
              </SignInButton>

              <SignUpButton>
                <button
                  type="button"
                  className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-teal-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
                >
                  Créer un compte
                </button>
              </SignUpButton>
            </Show>

            <Show when="signed-in">
              <Link
                href="/panier"
                className="rounded-lg px-3 py-2 text-sm font-medium text-teal-800 transition-colors hover:bg-teal-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
              >
                Panier
              </Link>

              <Link
                href="/commandes"
                className="rounded-lg px-3 py-2 text-sm font-medium text-teal-800 transition-colors hover:bg-teal-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
              >
                Mes commandes
              </Link>

              <LienAdmin />

              <div className="ml-1 border-l border-zinc-200 pl-3">
                <UserButton />
              </div>
            </Show>
          </Suspense>
        </div>
      </nav>
    </header>
  );
}
