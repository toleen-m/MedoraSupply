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
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
      <h1 className="mb-6 text-2xl font-semibold">Mon panier</h1>
      <Suspense fallback={<p className="text-zinc-600">Chargement du panier…</p>}>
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
      <div className="rounded-md border border-zinc-200 bg-white p-8 text-center">
        <p className="mb-4">Votre panier est vide</p>
        <Link href="/" className="font-medium text-teal-800 underline">
          Voir le catalogue
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
      <ul className="flex flex-1 flex-col gap-4">
        {lignes.map((ligne) => (
          <li key={ligne.productId} className="rounded-lg border border-zinc-200 bg-white p-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <h2 className="font-semibold">{ligne.nom}</h2>
                <p className="text-sm text-zinc-600">{ligne.saleFormat}</p>
                <p className="mt-1 text-sm">Prix unitaire : {formaterMontant(ligne.prixUnitaireCents)}</p>
              </div>
              <p className="font-semibold sm:text-right">
                <span className="sr-only">Montant de la ligne : </span>
                {formaterMontant(ligne.montantCents)}
              </p>
            </div>

            {/* Avertissement écrit en toutes lettres (UC-08 2a, ENF-10). */}
            {ligne.avertissement && (
              <p role="alert" className="mt-3 rounded-md bg-amber-50 px-3 py-2 text-sm font-medium text-amber-900">
                {ligne.avertissement}
              </p>
            )}

            <div className="mt-3">
              <ControlesLignePanier productId={ligne.productId} nom={ligne.nom} quantite={ligne.quantite} />
            </div>
          </li>
        ))}
      </ul>

      {/* Récapitulatif : sous-total, TPS et TVQ affichés séparément (RM-06). */}
      <section aria-labelledby="titre-recapitulatif" className="w-full rounded-lg border border-zinc-200 bg-white p-4 lg:w-80">
        <h2 id="titre-recapitulatif" className="mb-4 font-semibold">
          Récapitulatif
        </h2>
        {totaux ? (
          <dl className="flex flex-col gap-2 text-sm">
            <div className="flex justify-between">
              <dt>Sous-total</dt>
              <dd>{formaterMontant(totaux.base)}</dd>
            </div>
            <div className="flex justify-between">
              <dt>TPS (5 %)</dt>
              <dd>{formaterMontant(totaux.tps)}</dd>
            </div>
            <div className="flex justify-between">
              <dt>TVQ (9,975 %)</dt>
              <dd>{formaterMontant(totaux.tvq)}</dd>
            </div>
            <div className="mt-2 flex justify-between border-t border-zinc-200 pt-2 text-base font-semibold">
              <dt>Total</dt>
              <dd>{formaterMontant(totaux.total)}</dd>
            </div>
          </dl>
        ) : (
          <p className="text-sm text-red-700">{erreur}</p>
        )}
        {!peutCommander && totaux && (
          <p className="mt-4 text-sm text-amber-900">Veuillez corriger les produits signalés avant de commander.</p>
        )}
        {peutCommander && <BoutonPasserCommande />}
      </section>
    </div>
  );
}
