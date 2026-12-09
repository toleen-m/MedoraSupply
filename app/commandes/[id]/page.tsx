// Page d'une commande (US-08) et page de retour de Stripe après le paiement (US-09, US-10) ; réutilisée aussi pour US-11.
// Réservée au client propriétaire : une commande d'un autre client répond « introuvable » (RM-14).
// Avec cacheComponents, tout ce qui lit l'adresse, la session ou la base est dans un <Suspense>.
// Les montants affichés sont ceux enregistrés dans la commande (copie au moment de l'achat, RM-07).

import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { exigerUtilisateur } from "@/lib/acces";
import { lireCommande } from "@/lib/services/commande";
import { choisirEtatPaiement, type EtatPaiement } from "@/lib/services/etat-paiement";
import { formaterDate, formaterHeure, formaterMontant } from "@/lib/services/format";
import { commandeIdSchema, retourStripeParamsSchema } from "@/lib/validation/commande";
import { ActualiserCommande } from "./_composants/ActualiserCommande";
import { BoutonPayer } from "./_composants/BoutonPayer";

export const metadata = { title: "Ma commande | MedoraSupply" };

export default function PageCommande({ params, searchParams }: PageProps<"/commandes/[id]">) {
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8">
      <Suspense fallback={<p className="text-zinc-600">Chargement de la commande…</p>}>
        <DetailCommande params={params} searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function DetailCommande({ params, searchParams }: Pick<PageProps<"/commandes/[id]">, "params" | "searchParams">) {
  const user = await exigerUtilisateur(); // RM-01
  const id = commandeIdSchema.safeParse((await params).id);
  if (!id.success) notFound();

  const commande = await lireCommande(user.id, id.data); // filtrée par userId (RM-14)
  if (!commande) notFound();

  // Paramètres de retour de Stripe : toute valeur invalide est ignorée. session_id ne prouve rien (RM-11).
  const retour = retourStripeParamsSchema.parse(await searchParams);
  // Lu après la session (exigerUtilisateur) : la page est dynamique, l'heure est celle de la requête.
  const reservationExpiree = !commande.reservedUntil || commande.reservedUntil <= new Date();
  const etat = choisirEtatPaiement({
    statut: commande.status,
    dernierPaiement: commande.payments[0]?.status ?? null,
    reservationExpiree,
    retourStripe: retour.session_id !== undefined,
    annuleParClient: retour.paiement === "annule",
    heureReservation: !reservationExpiree && commande.reservedUntil ? formaterHeure(commande.reservedUntil) : undefined,
  });

  return (
    <article className="flex flex-col gap-6">
      <header>
        <h1 className="text-2xl font-semibold">Commande n° {commande.id}</h1>
        <p className="text-sm text-zinc-600">Passée le {formaterDate(commande.createdAt)}</p>
      </header>

      <EtatCommande
        orderId={commande.id}
        etat={etat}
        libelleMontant={formaterMontant(commande.totalCents)}
      />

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

      <Link href="/" className="font-medium text-teal-800 underline">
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
    <div className="rounded-md border border-zinc-200 bg-white p-4">
      {/* Seul le texte est dans la zone live : les boutons restent à l'extérieur (ENF-10). */}
      <div role="status">
        <p className="font-semibold">{etat.titre}</p>
        <p className="mt-1 text-sm text-zinc-700">{etat.message}</p>
      </div>
      {/* Le serveur revérifie tout au clic (propriétaire, statut, réservation) : ce bouton n'est qu'un raccourci. */}
      {etat.peutPayer && <BoutonPayer orderId={orderId} libelleMontant={libelleMontant} />}
      {etat.peutActualiser && <ActualiserCommande />}
    </div>
  );
}
