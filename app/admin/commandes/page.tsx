// Liste admin des commandes (US-15, RM-16) : toutes les commandes, filtrables par statut.
// Réservée à l'administrateur (proxy.ts + exigerAdmin() sur le serveur, ENF-03) : un client reçoit une 404.
// Avec cacheComponents, tout ce qui lit les paramètres, la session ou la base est dans un <Suspense>.

import Link from "next/link";
import { Suspense } from "react";
import { exigerAdmin } from "@/lib/acces";
import { listerToutesCommandes } from "@/lib/services/admin-commandes";
import {
  formaterDate,
  formaterMontant,
  LIBELLES_STATUT_COMMANDE,
} from "@/lib/services/format";
import { filtreCommandesAdminSchema } from "@/lib/validation/admin";

export const metadata = { title: "Commandes | Administration | MedoraSupply" };

const FILTRES = [
  { statut: undefined, libelle: "Toutes" },
  { statut: "PENDING", libelle: LIBELLES_STATUT_COMMANDE.PENDING },
  { statut: "PAID", libelle: "Payées" },
  { statut: "CANCELED", libelle: "Annulées" },
  { statut: "REFUNDED", libelle: "Remboursées" },
] as const;

export default function PageAdminCommandes({
  searchParams,
}: PageProps<"/admin/commandes">) {
  return (
    <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-10 sm:px-6">
      <div className="mb-8">
        <p className="mb-2 text-sm font-semibold uppercase tracking-[0.18em] text-teal-700">
          Espace administrateur
        </p>
        <h1 className="text-3xl font-bold tracking-tight text-zinc-900 sm:text-4xl">
          Gestion des commandes
        </h1>
        <p className="mt-2 text-zinc-600">
          Consultez les commandes des clients et suivez leur statut.
        </p>
      </div>

      <Suspense
        fallback={
          <div className="rounded-2xl border border-zinc-200 bg-white p-8 text-center text-zinc-600 shadow-sm">
            Chargement des commandes…
          </div>
        }
      >
        <ListeCommandesAdmin searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function ListeCommandesAdmin({
  searchParams,
}: Pick<PageProps<"/admin/commandes">, "searchParams">) {
  await exigerAdmin(); // avant toute lecture de la base
  const { statut } = filtreCommandesAdminSchema.parse(await searchParams);
  const commandes = await listerToutesCommandes(statut);

  return (
    <div className="flex flex-col gap-5">
      <section
        aria-label="Filtres des commandes"
        className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm"
      >
        <p className="mb-3 text-sm font-semibold text-zinc-700">
          Filtrer par statut
        </p>

        <nav aria-label="Filtrer par statut" className="flex flex-wrap gap-2">
          {FILTRES.map((filtre) => {
            const actif = filtre.statut === statut;

            return (
              <Link
                key={filtre.libelle}
                href={
                  filtre.statut
                    ? `/admin/commandes?statut=${filtre.statut}`
                    : "/admin/commandes"
                }
                aria-current={actif ? "page" : undefined}
                className={`rounded-xl border px-4 py-2 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 ${
                  actif
                    ? "border-teal-800 bg-teal-800 text-white shadow-sm"
                    : "border-zinc-200 bg-white text-zinc-700 hover:border-teal-300 hover:bg-teal-50 hover:text-teal-900"
                }`}
              >
                {filtre.libelle}
              </Link>
            );
          })}
        </nav>
      </section>

      {commandes.length === 0 ? (
        <div className="rounded-2xl border border-zinc-200 bg-white px-6 py-14 text-center shadow-sm">
          <div className="mx-auto mb-4 flex size-14 items-center justify-center rounded-full bg-teal-50 text-teal-700">
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              className="size-7"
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
          <h2 className="text-lg font-semibold text-zinc-900">
            Aucune commande trouvée
          </h2>
          <p className="mt-1 text-sm text-zinc-500">
            Aucune commande ne correspond à ce filtre.
          </p>
        </div>
      ) : (
        <section className="overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm">
          <div className="flex flex-col gap-1 border-b border-zinc-200 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="font-semibold text-zinc-900">
              Liste des commandes
            </h2>
            <p className="text-sm text-zinc-500">
              {commandes.length}{" "}
              {commandes.length > 1 ? "commandes" : "commande"}
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left text-sm">
              <thead className="bg-zinc-50 text-xs uppercase tracking-wider text-zinc-500">
                <tr>
                  <th scope="col" className="px-5 py-4 font-semibold">
                    Commande
                  </th>
                  <th scope="col" className="px-5 py-4 font-semibold">
                    Client
                  </th>
                  <th scope="col" className="px-5 py-4 font-semibold">
                    Date
                  </th>
                  <th scope="col" className="px-5 py-4 font-semibold">
                    Produits
                  </th>
                  <th scope="col" className="px-5 py-4 font-semibold">
                    Total
                  </th>
                  <th scope="col" className="px-5 py-4 font-semibold">
                    Statut
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-zinc-100">
                {commandes.map((commande) => (
                  <tr
                    key={commande.id}
                    className="transition hover:bg-teal-50/40"
                  >
                    <td className="whitespace-nowrap px-5 py-4">
                      <Link
                        href={`/admin/commandes/${commande.id}`}
                        className="font-semibold text-teal-800 underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
                      >
                        {commande.id}
                      </Link>
                    </td>

                    <td className="px-5 py-4">
                      <p className="font-medium text-zinc-900">
                        {commande.user.name}
                      </p>
                      <p className="mt-1 text-xs text-zinc-500">
                        {commande.user.email}
                      </p>
                    </td>

                    <td className="whitespace-nowrap px-5 py-4 text-zinc-600">
                      {formaterDate(commande.createdAt)}
                    </td>

                    <td className="px-5 py-4 text-zinc-600">
                      {commande._count.items}
                    </td>

                    <td className="whitespace-nowrap px-5 py-4 font-semibold tabular-nums text-zinc-900">
                      {formaterMontant(commande.totalCents)}
                    </td>

                    <td className="whitespace-nowrap px-5 py-4">
                      <span className="inline-flex rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-800">
                        {LIBELLES_STATUT_COMMANDE[commande.status]}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <p className="border-t border-zinc-100 px-5 py-3 text-xs text-zinc-500">
            Sélectionnez un numéro de commande pour consulter ses détails.
          </p>
        </section>
      )}
    </div>
  );
}
