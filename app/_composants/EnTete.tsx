// En-tête commun à toutes les pages : nom du site et connexion (Clerk).
// Les boutons de connexion d'Unaiza sont déplacés ici, en français.

import Link from "next/link";
import { Suspense } from "react";
import { Show, SignInButton, SignUpButton, UserButton } from "@clerk/nextjs";
import { utilisateurCourant } from "@/lib/acces";

/** Lien « Administration » : affiché seulement si l'utilisateur connecté est ADMIN (le rôle est lu dans notre base). */
async function LienAdmin() {
  const user = await utilisateurCourant();
  if (user?.role !== "ADMIN") return null;
  return (
    <Link href="/admin/commandes" className="rounded-md px-3 py-2 font-medium text-teal-800 hover:bg-teal-50">
      Administration
    </Link>
  );
}

export function EnTete() {
  return (
    <header className="border-b border-zinc-200 bg-white">
      <nav className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3" aria-label="Navigation principale">
        <Link href="/" className="text-lg font-semibold text-teal-800">
          MedoraSupply
        </Link>

        <div className="flex items-center gap-3">
          {/* L'état de connexion est dynamique : avec cacheComponents, il doit être dans un <Suspense>. */}
          <Suspense>
            <Show when="signed-out">
              <SignInButton>
                <button type="button" className="rounded-md px-3 py-2 font-medium text-teal-800 hover:bg-teal-50">
                  Se connecter
                </button>
              </SignInButton>
              <SignUpButton>
                <button type="button" className="rounded-md bg-teal-700 px-3 py-2 font-medium text-white hover:bg-teal-800">
                  Créer un compte
                </button>
              </SignUpButton>
            </Show>
            <Show when="signed-in">
              <Link href="/panier" className="rounded-md px-3 py-2 font-medium text-teal-800 hover:bg-teal-50">
                Panier
              </Link>
              <Link href="/commandes" className="rounded-md px-3 py-2 font-medium text-teal-800 hover:bg-teal-50">
                Mes commandes
              </Link>
              <LienAdmin />
              <UserButton />
            </Show>
          </Suspense>
        </div>
      </nav>
    </header>
  );
}
