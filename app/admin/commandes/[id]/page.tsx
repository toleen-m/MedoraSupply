// Détail admin d'une commande (US-15, RM-16) : client, produits, montants enregistrés et paiements.
// Réservé à l'administrateur (exigerAdmin() sur le serveur, ENF-03). Aucune donnée de carte n'existe dans notre base (RM-24).
// Avec cacheComponents, tout ce qui lit l'adresse, la session ou la base est dans un <Suspense>.

import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { exigerAdmin } from "@/lib/acces";
import { lireCommandeAdmin } from "@/lib/services/admin-commandes";
import {
  formaterDate,
  formaterHeure,
  formaterMontant,
  LIBELLES_STATUT_COMMANDE,
} from "@/lib/services/format";
import { commandeIdSchema } from "@/lib/validation/commande";
import { BoutonAnnulerCommande } from "./_composants/BoutonAnnulerCommande";

export const metadata = { title: "Commande | Administration | MedoraSupply" };

const LIBELLES_STATUT_PAIEMENT = {
  PENDING: "En attente",
  SUCCEEDED: "Réussi",
  FAILED: "Échoué",
} as const;

export default function PageAdminCommande({
  params,
}: PageProps<"/admin/commandes/[id]">) {
  return (
    <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-10 sm:px-6">
      <Suspense
        fallback={
          <div className="rounded-2xl border border-zinc-200 bg-white p-8 text-center text-zinc-600 shadow-sm">
            Chargement de la commande…
          </div>
        }
      >
        <DetailCommandeAdmin params={params} />
      </Suspense>
    </main>
  );
}

async function DetailCommandeAdmin({
  params,
}: Pick<PageProps<"/admin/commandes/[id]">, "params">) {
  await exigerAdmin();
  const id = commandeIdSchema.safeParse((await params).id);
  if (!id.success) notFound();

  const commande = await lireCommandeAdmin(id.data);
  if (!commande) notFound();

  return (
    <article className="flex flex-col gap-6">
      <header>
        <Link
          href="/admin/commandes"
          className="mb-5 inline-flex items-center gap-2 text-sm font-medium text-teal-800 transition hover:text-teal-950"
        >
          <span aria-hidden="true">←</span>
          Toutes les commandes
        </Link>

        <p className="mb-2 text-sm font-semibold uppercase tracking-[0.18em] text-teal-700">
          Espace administrateur
        </p>
        <h1 className="break-all text-3xl font-bold tracking-tight text-zinc-900 sm:text-4xl">
          Commande n° {commande.id}
        </h1>
        <p className="mt-2 text-sm text-zinc-500">
          Passée le {formaterDate(commande.createdAt)}
        </p>
      </header>

      <section
        aria-labelledby="titre-client"
        className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm sm:p-6"
      >
        <h2
          id="titre-client"
          className="mb-4 text-lg font-bold text-zinc-900"
        >
          Informations du client
        </h2>

        <div className="flex flex-col gap-1">
          <p className="font-semibold text-zinc-900">{commande.user.name}</p>
          <p className="break-all text-sm text-zinc-600">
            {commande.user.email}
          </p>
        </div>
      </section>

      <section
        aria-labelledby="titre-statut"
        className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm sm:p-6"
      >
        <h2
          id="titre-statut"
          className="mb-4 text-lg font-bold text-zinc-900"
        >
          État de la commande
        </h2>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-zinc-500">
              Statut actuel
            </p>
            <span className="mt-2 inline-flex rounded-full bg-teal-50 px-3 py-1.5 text-sm font-semibold text-teal-800">
              {LIBELLES_STATUT_COMMANDE[commande.status]}
            </span>
          </div>

          {commande.status === "PENDING" && commande.reservedUntil && (
            <div className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900">
              <p className="font-semibold">Réservation du stock</p>
              <p className="mt-1">
                Stock réservé jusqu&apos;à{" "}
                {formaterHeure(commande.reservedUntil)}.
              </p>
            </div>
          )}
        </div>

        {/* Seule une commande PENDING peut être annulée ; une commande PAID ne l'est jamais. */}
        {commande.status === "PENDING" && (
          <div className="mt-5 border-t border-zinc-100 pt-5">
            <p className="mb-3 text-sm text-zinc-600">
              Vous pouvez annuler cette commande tant qu&apos;elle est en attente.
            </p>
            <BoutonAnnulerCommande orderId={commande.id} />
          </div>
        )}
      </section>

      <section
        aria-labelledby="titre-produits"
        className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm sm:p-6"
      >
        <div className="mb-4 flex items-center justify-between">
          <h2
            id="titre-produits"
            className="text-lg font-bold text-zinc-900"
          >
            Produits commandés
          </h2>
          <span className="text-sm text-zinc-500">
            {commande.items.length}{" "}
            {commande.items.length > 1 ? "articles" : "article"}
          </span>
        </div>

        <ul className="flex flex-col divide-y divide-zinc-100">
          {commande.items.map((item) => (
            <li
              key={item.id}
              className="flex flex-col justify-between gap-3 py-4 sm:flex-row sm:items-center"
            >
              <div className="min-w-0">
                <p className="font-semibold text-zinc-900">
                  {item.productName}
                </p>
                <p className="mt-1 text-sm text-zinc-500">
                  {item.saleFormat} ·{" "}
                  {formaterMontant(item.unitPriceCents)} × {item.quantite}
                </p>
              </div>

              <p className="shrink-0 font-semibold tabular-nums text-zinc-900">
                {formaterMontant(item.unitPriceCents * item.quantite)}
              </p>
            </li>
          ))}
        </ul>

        {/* Montants enregistrés dans la commande (RM-07, RM-09) : jamais recalculés à l'affichage. */}
        <dl className="mt-4 flex flex-col gap-3 border-t border-zinc-200 pt-5 text-sm">
          <div className="flex justify-between gap-4 text-zinc-600">
            <dt>Sous-total</dt>
            <dd className="font-medium tabular-nums text-zinc-900">
              {formaterMontant(commande.subtotalCents)}
            </dd>
          </div>

          <div className="flex justify-between gap-4 text-zinc-600">
            <dt>TPS (5 %)</dt>
            <dd className="font-medium tabular-nums text-zinc-900">
              {formaterMontant(commande.tpsCents)}
            </dd>
          </div>

          <div className="flex justify-between gap-4 text-zinc-600">
            <dt>TVQ (9,975 %)</dt>
            <dd className="font-medium tabular-nums text-zinc-900">
              {formaterMontant(commande.tvqCents)}
            </dd>
          </div>

          <div className="mt-2 flex justify-between gap-4 border-t border-zinc-200 pt-4 text-base font-bold text-zinc-900">
            <dt>Total</dt>
            <dd className="tabular-nums text-teal-800">
              {formaterMontant(commande.totalCents)}
            </dd>
          </div>
        </dl>
      </section>

      <section
        aria-labelledby="titre-paiements"
        className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm sm:p-6"
      >
        <h2
          id="titre-paiements"
          className="mb-4 text-lg font-bold text-zinc-900"
        >
          Historique des paiements
        </h2>

        {commande.payments.length === 0 ? (
          <div className="rounded-xl bg-zinc-50 px-4 py-6 text-center">
            <p className="text-sm text-zinc-500">
              Aucun paiement enregistré.
            </p>
          </div>
        ) : (
          <ul className="flex flex-col divide-y divide-zinc-100">
            {commande.payments.map((paiement) => (
              <li
                key={paiement.id}
                className="flex flex-col justify-between gap-3 py-4 sm:flex-row sm:items-center"
              >
                <div>
                  <p className="font-semibold text-zinc-900">
                    {LIBELLES_STATUT_PAIEMENT[paiement.status]}
                  </p>
                  <p className="mt-1 text-sm text-zinc-500">
                    {formaterDate(paiement.createdAt)}
                  </p>
                </div>

                <p className="font-semibold tabular-nums text-zinc-900">
                  {formaterMontant(paiement.amountCents)}
                </p>
              </li>
            ))}
          </ul>
        )}

        <p className="mt-4 border-t border-zinc-100 pt-4 text-xs leading-relaxed text-zinc-500">
          Aucune donnée de carte bancaire n&apos;est conservée dans notre base
          de données.
        </p>
      </section>

      <Link
        href="/admin/commandes"
        className="inline-flex items-center gap-2 self-start text-sm font-semibold text-teal-800 transition hover:text-teal-950"
      >
        <span aria-hidden="true">←</span>
        Retour aux commandes
      </Link>
    </article>
  );
}
