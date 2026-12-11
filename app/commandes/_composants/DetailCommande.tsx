// Affichage d'une commande du client : état du paiement, produits et montants (US-08 à US-11).
// Partagé par /commandes/[id], /paiement/succes et /paiement/annule (B2), pour ne pas copier le même écran 3 fois.
// Composant serveur : la commande arrive déjà lue et filtrée par userId (RM-14). Rien n'est modifié ici :
// l'état vient de la base ; un retour de Stripe ne marque jamais la commande payée (RM-11).
// Les montants affichés sont ceux enregistrés dans la commande (copie au moment de l'achat, RM-07).

import Link from "next/link";
import type { CommandeDetail } from "@/lib/services/commande";
import { choisirEtatPaiement, type EtatPaiement } from "@/lib/services/etat-paiement";
import { formaterDate, formaterHeure, formaterMontant } from "@/lib/services/format";
import { ActualiserCommande } from "./ActualiserCommande";
import { BoutonPayer } from "./BoutonPayer";
import { BoutonRemettrePanier } from "./BoutonRemettrePanier";

type Proprietes = {
  commande: CommandeDetail;
  /** Le client revient de Stripe après avoir payé (page de succès) : « vérification en cours » tant que PENDING. */
  retourStripe: boolean;
  /** Le client a quitté la page de paiement de Stripe (page d'annulation). */
  annuleParClient: boolean;
  /** Heure de la requête (les pages sont dynamiques : lue après la session de l'utilisateur). */
  maintenant: Date;
};

export function DetailCommande({ commande, retourStripe, annuleParClient, maintenant }: Proprietes) {
  const reservationExpiree = !commande.reservedUntil || commande.reservedUntil <= maintenant;
  const etat = choisirEtatPaiement({
    statut: commande.status,
    dernierPaiement: commande.payments[0]?.status ?? null,
    reservationExpiree,
    retourStripe,
    annuleParClient,
    heureReservation: !reservationExpiree && commande.reservedUntil ? formaterHeure(commande.reservedUntil) : undefined,
  });

  return (
    <article className="flex flex-col gap-6">
      <header>
        <Link
          href="/commandes"
          className="mb-5 inline-flex items-center gap-2 text-sm font-medium text-teal-800 transition hover:text-teal-950"
        >
          <span aria-hidden="true">←</span>
          Mes commandes
        </Link>

        <p className="mb-2 text-sm font-semibold uppercase tracking-[0.18em] text-teal-700">Votre espace client</p>
        <h1 className="break-all text-3xl font-bold tracking-tight text-zinc-900 sm:text-4xl">
          Commande n° {commande.id}
        </h1>
        <p className="mt-2 text-sm text-zinc-500">Passée le {formaterDate(commande.createdAt)}</p>
      </header>

      <EtatCommande orderId={commande.id} etat={etat} libelleMontant={formaterMontant(commande.totalCents)} />

      <section aria-labelledby="titre-produits" className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 id="titre-produits" className="text-lg font-bold text-zinc-900">
            Produits commandés
          </h2>
          <span className="text-sm text-zinc-500">
            {commande.items.length} {commande.items.length > 1 ? "articles" : "article"}
          </span>
        </div>

        <ul className="flex flex-col divide-y divide-zinc-100">
          {commande.items.map((item) => (
            <li key={item.id} className="flex flex-col justify-between gap-3 py-4 sm:flex-row sm:items-center">
              <div className="min-w-0">
                <p className="font-semibold text-zinc-900">{item.productName}</p>
                <p className="mt-1 text-sm text-zinc-500">
                  {item.saleFormat} · {formaterMontant(item.unitPriceCents)} × {item.quantite}
                </p>
              </div>
              <p className="shrink-0 font-semibold tabular-nums text-zinc-900 sm:text-right">
                {formaterMontant(item.unitPriceCents * item.quantite)}
              </p>
            </li>
          ))}
        </ul>

        {/* Sous-total, TPS et TVQ séparés (RM-06) : valeurs enregistrées dans la commande. */}
        <dl className="mt-4 flex flex-col gap-3 border-t border-zinc-200 pt-5 text-sm">
          <div className="flex justify-between gap-4 text-zinc-600">
            <dt>Sous-total</dt>
            <dd className="font-medium tabular-nums text-zinc-900">{formaterMontant(commande.subtotalCents)}</dd>
          </div>
          <div className="flex justify-between gap-4 text-zinc-600">
            <dt>TPS (5 %)</dt>
            <dd className="font-medium tabular-nums text-zinc-900">{formaterMontant(commande.tpsCents)}</dd>
          </div>
          <div className="flex justify-between gap-4 text-zinc-600">
            <dt>TVQ (9,975 %)</dt>
            <dd className="font-medium tabular-nums text-zinc-900">{formaterMontant(commande.tvqCents)}</dd>
          </div>
          <div className="mt-2 flex justify-between gap-4 border-t border-zinc-200 pt-4 text-base font-bold text-zinc-900">
            <dt>Total</dt>
            <dd className="tabular-nums text-teal-800">{formaterMontant(commande.totalCents)}</dd>
          </div>
        </dl>
      </section>

      <Link
        href="/"
        className="inline-flex items-center gap-2 self-start text-sm font-semibold text-teal-800 transition hover:text-teal-950"
      >
        <span aria-hidden="true">←</span>
        Retour au catalogue
      </Link>
    </article>
  );
}

type ProprietesEtat = {
  orderId: string;
  etat: EtatPaiement;
  libelleMontant: string;
};

function EtatCommande({ orderId, etat, libelleMontant }: ProprietesEtat) {
  return (
    <section className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="mb-4 flex items-center gap-3">
        <span
          aria-hidden="true"
          className="flex size-10 shrink-0 items-center justify-center rounded-full bg-teal-50 text-teal-800"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="size-5">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l2.5 2.5M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
          </svg>
        </span>
        <h2 className="text-lg font-bold text-zinc-900">État de votre commande</h2>
      </div>

      {/* Seul le texte est dans la zone live : les boutons restent à l'extérieur (ENF-10). */}
      <div role="status">
        <p className="font-semibold text-zinc-900">{etat.titre}</p>
        <p className="mt-1 text-sm leading-relaxed text-zinc-600">{etat.message}</p>
      </div>

      {/* Le serveur revérifie tout au clic (propriétaire, statut, réservation) : ces boutons ne sont que des raccourcis. */}
      {etat.peutPayer && (
        <div className="mt-5">
          <BoutonPayer orderId={orderId} libelleMontant={libelleMontant} />
        </div>
      )}
      {etat.peutActualiser && (
        <div className="mt-4">
          <ActualiserCommande />
        </div>
      )}
      {etat.peutRemettreAuPanier && (
        <div className="mt-4">
          <BoutonRemettrePanier orderId={orderId} />
        </div>
      )}
    </section>
  );
}
