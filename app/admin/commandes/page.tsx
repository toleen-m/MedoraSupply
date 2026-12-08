// Liste admin des commandes (US-15, RM-16) : toutes les commandes, filtrables par statut.
// Réservée à l'administrateur (proxy.ts + exigerAdmin() sur le serveur, ENF-03) : un client reçoit une 404.
// Avec cacheComponents, tout ce qui lit les paramètres, la session ou la base est dans un <Suspense>.

import Link from "next/link";
import { Suspense } from "react";
import { exigerAdmin } from "@/lib/acces";
import { listerToutesCommandes } from "@/lib/services/admin-commandes";
import { formaterDate, formaterMontant, LIBELLES_STATUT_COMMANDE } from "@/lib/services/format";
import { filtreCommandesAdminSchema } from "@/lib/validation/admin";

export const metadata = { title: "Commandes | Administration | MedoraSupply" };

const FILTRES = [
  { statut: undefined, libelle: "Toutes" },
  { statut: "PENDING", libelle: LIBELLES_STATUT_COMMANDE.PENDING },
  { statut: "PAID", libelle: "Payées" },
  { statut: "CANCELED", libelle: "Annulées" },
  { statut: "REFUNDED", libelle: "Remboursées" },
] as const;

export default function PageAdminCommandes({ searchParams }: PageProps<"/admin/commandes">) {
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
      <h1 className="mb-6 text-2xl font-semibold">Commandes</h1>
      <Suspense fallback={<p className="text-zinc-600">Chargement des commandes…</p>}>
        <ListeCommandesAdmin searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function ListeCommandesAdmin({ searchParams }: Pick<PageProps<"/admin/commandes">, "searchParams">) {
  await exigerAdmin(); // avant toute lecture de la base
  const { statut } = filtreCommandesAdminSchema.parse(await searchParams); // valeur inconnue -> toutes les commandes
  const commandes = await listerToutesCommandes(statut);

  return (
    <div className="flex flex-col gap-4">
      <nav aria-label="Filtrer par statut" className="flex flex-wrap gap-2">
        {FILTRES.map((filtre) => {
          const actif = filtre.statut === statut;
          return (
            <Link
              key={filtre.libelle}
              href={filtre.statut ? `/admin/commandes?statut=${filtre.statut}` : "/admin/commandes"}
              aria-current={actif ? "page" : undefined}
              className={`rounded-md border px-3 py-1.5 text-sm font-medium ${
                actif ? "border-teal-700 bg-teal-700 text-white" : "border-zinc-300 bg-white text-teal-800 hover:bg-teal-50"
              }`}
            >
              {filtre.libelle}
            </Link>
          );
        })}
      </nav>

      {commandes.length === 0 ? (
        <p className="rounded-lg border border-zinc-200 bg-white p-4">Aucune commande.</p>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-zinc-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-zinc-200 bg-zinc-50">
              <tr>
                <th scope="col" className="px-4 py-2">Commande</th>
                <th scope="col" className="px-4 py-2">Client</th>
                <th scope="col" className="px-4 py-2">Date</th>
                <th scope="col" className="px-4 py-2">Produits</th>
                <th scope="col" className="px-4 py-2">Total</th>
                <th scope="col" className="px-4 py-2">Statut</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200">
              {commandes.map((commande) => (
                <tr key={commande.id}>
                  <td className="px-4 py-2">
                    <Link href={`/admin/commandes/${commande.id}`} className="font-medium text-teal-800 underline">
                      {commande.id}
                    </Link>
                  </td>
                  <td className="px-4 py-2">
                    <p>{commande.user.name}</p>
                    <p className="text-zinc-600">{commande.user.email}</p>
                  </td>
                  <td className="px-4 py-2">{formaterDate(commande.createdAt)}</td>
                  <td className="px-4 py-2">{commande._count.items}</td>
                  <td className="px-4 py-2 font-medium">{formaterMontant(commande.totalCents)}</td>
                  <td className="px-4 py-2">{LIBELLES_STATUT_COMMANDE[commande.status]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
