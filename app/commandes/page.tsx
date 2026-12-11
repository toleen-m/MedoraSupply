// Page « Mes commandes » (US-11, UC-11).
// Réservée aux clients connectés (RM-01) : seules les commandes de l'utilisateur sont lues (RM-14).
// Avec cacheComponents, tout ce qui lit la session ou la base est dans un <Suspense>.
// Les montants sont des cents (RM-09), formatés à l'affichage seulement.

import Link from "next/link";
import { Suspense } from "react";
import { exigerUtilisateur } from "@/lib/acces";
import { listerCommandes } from "@/lib/services/commande";
import { formaterDate, formaterMontant, LIBELLES_STATUT_COMMANDE, statutAffiche } from "@/lib/services/format";

export const metadata = { title: "Mes commandes | MedoraSupply" };

export default function PageMesCommandes() {
  return (
    <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-10 sm:px-6">
      <div className="mb-8">
        <p className="mb-2 text-sm font-semibold uppercase tracking-[0.18em] text-teal-700">
          Votre espace client
        </p>
        <h1 className="text-3xl font-bold tracking-tight text-zinc-900 sm:text-4xl">
          Mes commandes
        </h1>
        <p className="mt-2 text-zinc-600">
          Consultez vos commandes et retrouvez leurs détails.
        </p>
      </div>

      <Suspense
        fallback={
          <div className="rounded-2xl border border-zinc-200 bg-white p-8 text-center text-zinc-600 shadow-sm">
            Chargement de vos commandes…
          </div>
        }
      >
        <ListeCommandes />
      </Suspense>
    </main>
  );
}

async function ListeCommandes() {
  const user = await exigerUtilisateur(); // RM-01
  const commandes = await listerCommandes(user.id); // filtrées par userId (RM-14)
  const maintenant = new Date(); // lu après la session : la page est dynamique

  if (commandes.length === 0) {
    return (
      <div className="rounded-2xl border border-zinc-200 bg-white px-6 py-16 text-center shadow-sm">
        <div className="mx-auto mb-5 flex size-16 items-center justify-center rounded-full bg-teal-50 text-teal-700">
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            className="size-8"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M7 3h8l5 5v13H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z"
            />
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M15 3v5h5M9 13h6M9 17h6"
            />
          </svg>
        </div>

        <h2 className="text-xl font-semibold text-zinc-900">
          Aucune commande pour le moment
        </h2>
        <p className="mx-auto mt-2 max-w-md text-sm text-zinc-600">
          Vous n&apos;avez encore passé aucune commande. Parcourez notre
          catalogue pour découvrir nos produits.
        </p>

        <Link
          href="/"
          className="mt-6 inline-flex items-center justify-center rounded-xl bg-teal-800 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
        >
          Parcourir le catalogue
        </Link>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-lg font-semibold text-zinc-900">
          Historique des commandes
        </h2>
        <span className="text-sm text-zinc-500">
          {commandes.length} {commandes.length > 1 ? "commandes" : "commande"}
        </span>
      </div>

      <ul className="flex flex-col gap-4">
        {commandes.map((commande) => (
          <li key={commande.id}>
            <Link
              href={`/commandes/${commande.id}`}
              className="group block rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-teal-300 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 sm:p-6"
            >
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <p className="text-xs font-semibold uppercase tracking-wider text-teal-700">
                    Commande
                  </p>
                  <h3 className="mt-1 break-all text-base font-bold text-zinc-900 transition group-hover:text-teal-800">
                    N° {commande.id}
                  </h3>
                  <p className="mt-2 text-sm text-zinc-500">
                    {formaterDate(commande.createdAt)}
                  </p>
                  <p className="mt-1 text-sm text-zinc-600">
                    {commande._count.items}{" "}
                    {commande._count.items > 1 ? "produits" : "produit"}
                  </p>
                </div>

                <div className="flex items-center justify-between gap-4 border-t border-zinc-100 pt-4 sm:flex-col sm:items-end sm:border-0 sm:pt-0">
                  <div className="sm:text-right">
                    <p className="text-xs font-medium text-zinc-500">
                      Montant total
                    </p>
                    <p className="mt-1 text-lg font-bold tabular-nums text-teal-800">
                      {formaterMontant(commande.totalCents)}
                    </p>
                    <p className="mt-2 inline-flex rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-800">
                      {/* PENDING dont la réservation est finie : affichée « Annulée » (la base n'est pas modifiée). */}
                      {LIBELLES_STATUT_COMMANDE[statutAffiche(commande.status, commande.reservedUntil, maintenant)]}
                    </p>
                  </div>

                  <span
                    aria-hidden="true"
                    className="text-xl text-zinc-400 transition group-hover:translate-x-1 group-hover:text-teal-700"
                  >
                    →
                  </span>
                </div>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
