// Carte d'un produit dans le catalogue (US-01) : nom, format de vente, prix, disponibilité.

import Link from "next/link";
import type { ProduitCatalogue } from "@/lib/services/catalogue";
import { formaterMontant, LIBELLES_CATEGORIE } from "@/lib/services/format";

type Props = {
  produit: ProduitCatalogue;
};

export function CarteProduit({ produit }: Props) {
  const indisponible = produit.stock === 0;

  return (
    <Link
      href={`/produits/${produit.id}`}
      className="flex h-full flex-col rounded-lg border border-zinc-200 bg-white p-4 hover:border-teal-600 focus-visible:outline-2 focus-visible:outline-teal-700"
    >
      {/* Zone neutre en attendant les images : on affiche la catégorie. */}
      <div className="mb-4 flex h-32 items-center justify-center rounded-md bg-zinc-100 text-sm text-zinc-600">
        {LIBELLES_CATEGORIE[produit.category]}
      </div>

      <h2 className="font-semibold">{produit.name}</h2>
      <p className="text-sm text-zinc-600">{produit.saleFormat}</p>

      <div className="mt-auto flex items-center justify-between pt-4">
        <span className="text-lg font-semibold">{formaterMontant(produit.priceCents)}</span>
        {/* Écrit en toutes lettres : la couleur seule ne suffit pas (US-01 critère 2, ENF-10). */}
        {indisponible && (
          <span className="rounded-full bg-zinc-200 px-2 py-1 text-xs font-medium text-zinc-800">Indisponible</span>
        )}
      </div>
    </Link>
  );
}
