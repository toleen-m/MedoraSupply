// Page Panier (US-06, US-07) : réservée aux utilisateurs connectés (proxy.ts + exigerUtilisateur, RM-01).
// Avec cacheComponents, tout ce qui lit la session ou la base est dans un <Suspense>.
// Les montants affichés viennent du service (prix lus dans la base, calculs en cents) : RM-05, RM-06, RM-08.

import Link from "next/link";
import { Suspense } from "react";
import { exigerUtilisateur } from "@/lib/acces";
import { lirePanier } from "@/lib/services/panier";
import { formaterMontant } from "@/lib/services/format";
import { BoutonPasserCommande } from "./_composants/BoutonPasserCommande";
import { ControlesLignePanier } from "./_composants/ControlesLignePanier";

export default function PagePanier() {
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6">
      <div className="mb-8">
        <p className="mb-2 text-sm font-semibold uppercase tracking-[0.18em] text-teal-700">
          Votre sélection
        </p>
        <h1 className="text-3xl font-bold tracking-tight text-zinc-900 sm:text-4xl">
          Mon panier
        </h1>
        <p className="mt-2 text-zinc-600">
          Retrouvez vos articles et vérifiez votre commande avant de continuer.
        </p>
      </div>

      <Suspense
        fallback={
          <div className="rounded-2xl border border-zinc-200 bg-white p-8 text-center text-zinc-600 shadow-sm">
            Chargement du panier…
          </div>
        }
      >
        <ContenuPanier />
      </Suspense>
    </main>
  );
}

async function ContenuPanier() {
  const user = await exigerUtilisateur();
  const { lignes, totaux, peutCommander, erreur } = await lirePanier(user.id);

  // US-07, critère 3.
  if (lignes.length === 0) {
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
              d="M3 3h2l2.2 11.2a2 2 0 0 0 2 1.6h8.6a2 2 0 0 0 2-1.6L21 7H6"
            />
            <circle cx="10" cy="20" r="1" />
            <circle cx="18" cy="20" r="1" />
          </svg>
        </div>

        <h2 className="text-xl font-semibold text-zinc-900">
          Votre panier est vide
        </h2>
        <p className="mx-auto mt-2 max-w-md text-sm text-zinc-600">
          Vous n’avez pas encore ajouté de produits à votre panier.
          Découvrez notre catalogue pour commencer.
        </p>

        <Link
          href="/"
          className="mt-6 inline-flex items-center justify-center rounded-xl bg-teal-800 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
        >
          Voir le catalogue
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
      <section aria-label="Articles dans votre panier" className="min-w-0 flex-1">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-zinc-900">
            Vos articles
          </h2>
          <span className="text-sm text-zinc-500">
            {lignes.length} {lignes.length > 1 ? "articles" : "article"}
          </span>
        </div>

        <ul className="flex flex-col gap-4">
          {lignes.map((ligne) => (
            <li
              key={ligne.productId}
              className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm transition hover:border-teal-200 hover:shadow-md sm:p-6"
            >
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <h3 className="text-base font-semibold text-zinc-900">
                    {ligne.nom}
                  </h3>
                  <p className="mt-1 text-sm text-zinc-500">
                    {ligne.saleFormat}
                  </p>
                  <p className="mt-3 text-sm text-zinc-600">
                    Prix unitaire :{" "}
                    <span className="font-medium text-zinc-800">
                      {formaterMontant(ligne.prixUnitaireCents)}
                    </span>
                  </p>
                </div>

                <p className="shrink-0 text-lg font-bold text-teal-800 sm:text-right">
                  <span className="sr-only">Montant de la ligne : </span>
                  {formaterMontant(ligne.montantCents)}
                </p>
              </div>

              {/* Avertissement écrit en toutes lettres (UC-08 2a, ENF-10). */}
              {ligne.avertissement && (
                <p
                  role="alert"
                  className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-900"
                >
                  {ligne.avertissement}
                </p>
              )}

              <div className="mt-5 border-t border-zinc-100 pt-4">
                <ControlesLignePanier
                  productId={ligne.productId}
                  nom={ligne.nom}
                  quantite={ligne.quantite}
                />
              </div>
            </li>
          ))}
        </ul>
      </section>

      {/* Récapitulatif : sous-total, TPS et TVQ affichés séparément (RM-06). */}
      <section
        aria-labelledby="titre-recapitulatif"
        className="w-full rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm lg:sticky lg:top-24 lg:w-80 lg:shrink-0"
      >
        <h2
          id="titre-recapitulatif"
          className="mb-5 text-lg font-bold text-zinc-900"
        >
          Récapitulatif
        </h2>

        {totaux ? (
          <dl className="flex flex-col gap-3 text-sm">
            <div className="flex justify-between gap-4 text-zinc-600">
              <dt>Sous-total</dt>
              <dd className="font-medium tabular-nums text-zinc-900">
                {formaterMontant(totaux.base)}
              </dd>
            </div>

            <div className="flex justify-between gap-4 text-zinc-600">
              <dt>TPS (5 %)</dt>
              <dd className="font-medium tabular-nums text-zinc-900">
                {formaterMontant(totaux.tps)}
              </dd>
            </div>

            <div className="flex justify-between gap-4 text-zinc-600">
              <dt>TVQ (9,975 %)</dt>
              <dd className="font-medium tabular-nums text-zinc-900">
                {formaterMontant(totaux.tvq)}
              </dd>
            </div>

            <div className="mt-2 flex justify-between gap-4 border-t border-zinc-200 pt-4 text-base font-bold text-zinc-900">
              <dt>Total</dt>
              <dd className="tabular-nums text-teal-800">
                {formaterMontant(totaux.total)}
              </dd>
            </div>
          </dl>
        ) : (
          <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">
            {erreur}
          </p>
        )}

        {!peutCommander && totaux && (
          <p className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
            Veuillez corriger les produits signalés avant de commander.
          </p>
        )}

        {peutCommander && (
          <div className="mt-6 border-t border-zinc-100 pt-5">
            <BoutonPasserCommande />
          </div>
        )}

        <p className="mt-4 text-center text-xs leading-relaxed text-zinc-500">
          Les taxes applicables sont affichées séparément dans le récapitulatif.
        </p>
      </section>
    </div>
  );
}
