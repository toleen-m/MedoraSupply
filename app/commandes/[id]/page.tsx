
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
    <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-10 sm:px-6">
      <Suspense
        fallback={
          <div className="rounded-2xl border border-zinc-200 bg-white p-8 text-center text-zinc-600 shadow-sm">
            Chargement de la commande…
          </div>
        }
      >
        <DetailCommande params={params} searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function DetailCommande({
  params,
  searchParams,
}: Pick<PageProps<"/commandes/[id]">, "params" | "searchParams">) {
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
    heureReservation:
      !reservationExpiree && commande.reservedUntil
        ? formaterHeure(commande.reservedUntil)
        : undefined,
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

        <p className="mb-2 text-sm font-semibold uppercase tracking-[0.18em] text-teal-700">
          Votre espace client
        </p>
        <h1 className="break-all text-3xl font-bold tracking-tight text-zinc-900 sm:text-4xl">
          Commande n° {commande.id}
        </h1>
        <p className="mt-2 text-sm text-zinc-500">
          Passée le {formaterDate(commande.createdAt)}
        </p>
      </header>

      <EtatCommande
        orderId={commande.id}
        etat={etat}
        libelleMontant={formaterMontant(commande.totalCents)}
      />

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
                  {item.saleFormat} · {formaterMontant(item.unitPriceCents)} ×{" "}
                  {item.quantite}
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
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            className="size-5"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M12 8v4l2.5 2.5M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"
            />
          </svg>
        </span>
        <h2 className="text-lg font-bold text-zinc-900">
          État de votre commande
        </h2>
      </div>

      {/* Seul le texte est dans la zone live : les boutons restent à l'extérieur (ENF-10). */}
      <div role="status" aria-live="polite">
        <p className="font-semibold text-zinc-900">{etat.titre}</p>
        <p className="mt-1 text-sm leading-relaxed text-zinc-600">
          {etat.message}
        </p>
      </div>

      {/* Le serveur revérifie tout au clic (propriétaire, statut, réservation) : ce bouton n'est qu'un raccourci. */}
      {etat.peutPayer && (
        <div className="mt-5">
          <BoutonPayer
            orderId={orderId}
            libelleMontant={libelleMontant}
          />
        </div>
      )}

      {etat.peutActualiser && (
        <div className="mt-4">
          <ActualiserCommande />
        </div>
      )}
    </section>
  );
}
