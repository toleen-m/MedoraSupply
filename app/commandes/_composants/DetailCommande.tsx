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
        <h1 className="text-2xl font-semibold">Commande n° {commande.id}</h1>
        <p className="text-sm text-zinc-600">Passée le {formaterDate(commande.createdAt)}</p>
      </header>

      <EtatCommande orderId={commande.id} etat={etat} libelleMontant={formaterMontant(commande.totalCents)} />

      <section aria-labelledby="titre-produits" className="rounded-lg border border-zinc-200 bg-white p-4">
        <h2 id="titre-produits" className="mb-3 font-semibold">
          Produits
        </h2>
        <ul className="flex flex-col divide-y divide-zinc-200">
          {commande.items.map((item) => (
            <li key={item.id} className="flex justify-between gap-4 py-3">
              <div>
                <p className="font-medium">{item.productName}</p>
                <p className="text-sm text-zinc-600">
                  {item.saleFormat} · {formaterMontant(item.unitPriceCents)} × {item.quantite}
                </p>
              </div>
              <p className="font-semibold">{formaterMontant(item.unitPriceCents * item.quantite)}</p>
            </li>
          ))}
        </ul>

        {/* Sous-total, TPS et TVQ séparés (RM-06) : valeurs enregistrées dans la commande. */}
        <dl className="mt-4 flex flex-col gap-2 border-t border-zinc-200 pt-4 text-sm">
          <div className="flex justify-between">
            <dt>Sous-total</dt>
            <dd>{formaterMontant(commande.subtotalCents)}</dd>
          </div>
          <div className="flex justify-between">
            <dt>TPS (5 %)</dt>
            <dd>{formaterMontant(commande.tpsCents)}</dd>
          </div>
          <div className="flex justify-between">
            <dt>TVQ (9,975 %)</dt>
            <dd>{formaterMontant(commande.tvqCents)}</dd>
          </div>
          <div className="mt-2 flex justify-between border-t border-zinc-200 pt-2 text-base font-semibold">
            <dt>Total</dt>
            <dd>{formaterMontant(commande.totalCents)}</dd>
          </div>
        </dl>
      </section>

      <div className="flex flex-wrap gap-4">
        <Link href="/commandes" className="font-medium text-teal-800 underline">
          Mes commandes
        </Link>
        <Link href="/" className="font-medium text-teal-800 underline">
          Retour au catalogue
        </Link>
      </div>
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
    <div className="rounded-md border border-zinc-200 bg-white p-4">
      {/* Seul le texte est dans la zone live : les boutons restent à l'extérieur (ENF-10). */}
      <div role="status">
        <p className="font-semibold">{etat.titre}</p>
        <p className="mt-1 text-sm text-zinc-700">{etat.message}</p>
      </div>
      {/* Le serveur revérifie tout au clic (propriétaire, statut, réservation) : ce bouton n'est qu'un raccourci. */}
      {etat.peutPayer && <BoutonPayer orderId={orderId} libelleMontant={libelleMontant} />}
      {etat.peutActualiser && <ActualiserCommande />}
      {etat.peutRemettreAuPanier && <BoutonRemettrePanier orderId={orderId} />}
    </div>
  );
}
