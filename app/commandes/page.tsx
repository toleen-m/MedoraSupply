// Page « Mes commandes » (US-11, UC-11).
// Réservée aux clients connectés (RM-01) : seules les commandes de l'utilisateur sont lues (RM-14).
// Avec cacheComponents, tout ce qui lit la session ou la base est dans un <Suspense>.
// Les montants sont des cents (RM-09), formatés à l'affichage seulement.

import Link from "next/link";
import { Suspense } from "react";
import { exigerUtilisateur } from "@/lib/acces";
import { listerCommandes } from "@/lib/services/commande";
import { formaterDate, formaterMontant, LIBELLES_STATUT_COMMANDE, statutAffiche } from "@/lib/services/format";

export const metadata = { title: "Mes commandes | MedoraSupply" };

export default function PageMesCommandes() {
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8">
      <h1 className="mb-6 text-2xl font-semibold">Mes commandes</h1>
      <Suspense fallback={<p className="text-zinc-600">Chargement de vos commandes…</p>}>
        <ListeCommandes />
      </Suspense>
    </main>
  );
}

async function ListeCommandes() {
  const user = await exigerUtilisateur(); // RM-01
  const commandes = await listerCommandes(user.id); // filtrées par userId (RM-14)
  const maintenant = new Date(); // lu après la session : la page est dynamique

  if (commandes.length === 0) {
    return (
      <div className="rounded-lg border border-zinc-200 bg-white p-4">
        <p>Vous n&apos;avez encore passé aucune commande.</p>
        <Link href="/" className="mt-2 inline-block font-medium text-teal-800 underline">
          Parcourir le catalogue
        </Link>
      </div>
    );
  }

  return (
    <ul className="flex flex-col gap-3">
      {commandes.map((commande) => (
        <li key={commande.id}>
          <Link
            href={`/commandes/${commande.id}`}
            className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-zinc-200 bg-white p-4 hover:border-teal-700"
          >
            <div>
              <p className="font-medium">Commande n° {commande.id}</p>
              <p className="text-sm text-zinc-600">
                {formaterDate(commande.createdAt)} · {commande._count.items}{" "}
                {commande._count.items > 1 ? "produits" : "produit"}
              </p>
            </div>
            <div className="text-right">
              <p className="font-semibold">{formaterMontant(commande.totalCents)}</p>
              <p className="text-sm text-zinc-700">{LIBELLES_STATUT_COMMANDE[statutAffiche(commande.status, commande.reservedUntil, maintenant)]}</p>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}
