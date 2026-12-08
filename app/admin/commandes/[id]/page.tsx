// Détail admin d'une commande (US-15, RM-16) : client, produits, montants enregistrés et paiements.
// Réservé à l'administrateur (exigerAdmin() sur le serveur, ENF-03). Aucune donnée de carte n'existe dans notre base (RM-24).
// Avec cacheComponents, tout ce qui lit l'adresse, la session ou la base est dans un <Suspense>.

import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { exigerAdmin } from "@/lib/acces";
import { lireCommandeAdmin } from "@/lib/services/admin-commandes";
import { formaterDate, formaterHeure, formaterMontant, LIBELLES_STATUT_COMMANDE } from "@/lib/services/format";
import { commandeIdSchema } from "@/lib/validation/commande";
import { BoutonAnnulerCommande } from "./_composants/BoutonAnnulerCommande";

export const metadata = { title: "Commande | Administration | MedoraSupply" };

const LIBELLES_STATUT_PAIEMENT = { PENDING: "En attente", SUCCEEDED: "Réussi", FAILED: "Échoué" } as const;

export default function PageAdminCommande({ params }: PageProps<"/admin/commandes/[id]">) {
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8">
      <Suspense fallback={<p className="text-zinc-600">Chargement de la commande…</p>}>
        <DetailCommandeAdmin params={params} />
      </Suspense>
    </main>
  );
}

async function DetailCommandeAdmin({ params }: Pick<PageProps<"/admin/commandes/[id]">, "params">) {
  await exigerAdmin();
  const id = commandeIdSchema.safeParse((await params).id);
  if (!id.success) notFound();

  const commande = await lireCommandeAdmin(id.data);
  if (!commande) notFound();

  return (
    <article className="flex flex-col gap-6">
      <header>
        <h1 className="text-2xl font-semibold">Commande n° {commande.id}</h1>
        <p className="text-sm text-zinc-600">Passée le {formaterDate(commande.createdAt)}</p>
        <p className="text-sm text-zinc-600">
          Client : {commande.user.name} ({commande.user.email})
        </p>
      </header>

      <div role="status" className="rounded-md border border-zinc-200 bg-white p-4">
        <p className="font-semibold">Statut : {LIBELLES_STATUT_COMMANDE[commande.status]}</p>
        {commande.status === "PENDING" && commande.reservedUntil && (
          <p className="mt-1 text-sm text-zinc-700">
            Stock réservé jusqu&apos;à {formaterHeure(commande.reservedUntil)}.
          </p>
        )}
        {/* Seule une commande PENDING peut être annulée ; une commande PAID ne l'est jamais. */}
        {commande.status === "PENDING" && (
          <div className="mt-3">
            <BoutonAnnulerCommande orderId={commande.id} />
          </div>
        )}
      </div>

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

        {/* Montants enregistrés dans la commande (RM-07, RM-09) : jamais recalculés à l'affichage. */}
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

      <section aria-labelledby="titre-paiements" className="rounded-lg border border-zinc-200 bg-white p-4">
        <h2 id="titre-paiements" className="mb-3 font-semibold">
          Paiements
        </h2>
        {commande.payments.length === 0 ? (
          <p className="text-sm text-zinc-600">Aucun paiement enregistré.</p>
        ) : (
          <ul className="flex flex-col divide-y divide-zinc-200">
            {commande.payments.map((paiement) => (
              <li key={paiement.id} className="flex justify-between gap-4 py-2 text-sm">
                <div>
                  <p className="font-medium">{LIBELLES_STATUT_PAIEMENT[paiement.status]}</p>
                  <p className="text-zinc-600">{formaterDate(paiement.createdAt)}</p>
                </div>
                <p className="font-semibold">{formaterMontant(paiement.amountCents)}</p>
              </li>
            ))}
          </ul>
        )}
      </section>

      <Link href="/admin/commandes" className="font-medium text-teal-800 underline">
        Retour aux commandes
      </Link>
    </article>
  );
}
