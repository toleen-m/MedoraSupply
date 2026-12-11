// Carte d'un produit dans le catalogue (US-01) : image, nom, format de vente, prix avant et après taxes (A5), disponibilité.
// Pour l'administrateur seulement (US-14) : stock exact, unités réservées et vendues.

import Link from "next/link";
import type { ChiffresProduit } from "@/lib/services/admin-produits";
import type { ProduitCatalogue } from "@/lib/services/catalogue";
import { libellesPrix } from "@/lib/services/format";
import { ImageProduit } from "./ImageProduit";

type Props = {
  produit: ProduitCatalogue;
  /** Donné seulement quand l'utilisateur connecté est ADMIN (vérifié sur le serveur, dans GrilleProduits). */
  chiffresAdmin?: ChiffresProduit;
};

export function CarteProduit({ produit, chiffresAdmin }: Props) {
  const indisponible = produit.stock === 0;
  const prix = libellesPrix(produit.priceCents); // calculé sur le serveur, à partir du prix de la base

  return (
    <Link
      href={`/produits/${produit.id}`}
      className="flex h-full flex-col rounded-lg border border-zinc-200 bg-white p-4 hover:border-teal-600 focus-visible:outline-2 focus-visible:outline-teal-700"
    >
      <ImageProduit
        nom={produit.name}
        categorie={produit.category}
        imageUrl={produit.imageUrl}
        className="mb-4 h-32 rounded-md"
        sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
      />

      <h2 className="font-semibold">{produit.name}</h2>
      <p className="text-sm text-zinc-600">{produit.saleFormat}</p>

      {chiffresAdmin && (
        <dl className="mt-3 grid grid-cols-3 gap-2 rounded-md bg-teal-50 p-2 text-center text-sm">
          <div>
            <dt className="text-zinc-700">Stock disponible</dt>
            <dd className="font-semibold">{produit.stock}</dd>
          </div>
          <div>
            <dt className="text-zinc-700">Réservé</dt>
            <dd className="font-semibold">{chiffresAdmin.reserve}</dd>
          </div>
          <div>
            <dt className="text-zinc-700">Vendu</dt>
            <dd className="font-semibold">{chiffresAdmin.vendu}</dd>
          </div>
        </dl>
      )}

      <div className="mt-auto flex items-end justify-between gap-2 pt-4">
        <p className="flex flex-col">
          <span>
            <span className="text-lg font-semibold">{prix.avantTaxes}</span>
            <span className="text-sm text-zinc-600"> avant taxes</span>
          </span>
          <span className="text-sm text-zinc-700">{prix.taxesIncluses} taxes incluses</span>
        </p>
        {/* Écrit en toutes lettres : la couleur seule ne suffit pas (US-01 critère 2, ENF-10). */}
        {indisponible && (
          <span className="rounded-full bg-zinc-200 px-2 py-1 text-xs font-medium text-zinc-800">Indisponible</span>
        )}
      </div>
    </Link>
  );
}
