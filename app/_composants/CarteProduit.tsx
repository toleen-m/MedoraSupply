// Carte d'un produit dans le catalogue (US-01) : nom, format de vente, prix avant et après taxes (A5), disponibilité.

import Link from "next/link";
import type { ProduitCatalogue } from "@/lib/services/catalogue";
import { LIBELLES_CATEGORIE, libellesPrix } from "@/lib/services/format";

type Props = {
  produit: ProduitCatalogue;
};

export function CarteProduit({ produit }: Props) {
  const indisponible = produit.stock === 0;
  const prix = libellesPrix(produit.priceCents); // calculé sur le serveur, à partir du prix de la base

  return (
    <Link
      href={`/produits/${produit.id}`}
      className="group flex h-full flex-col overflow-hidden rounded-2xl border border-zinc-200/80 bg-white shadow-sm transition-all duration-200 hover:-translate-y-1 hover:border-teal-200 hover:shadow-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
    >
      {/* Zone neutre en attendant les images des produits. */}
      <div className="relative flex h-44 items-center justify-center bg-gradient-to-br from-teal-50 via-zinc-50 to-teal-100/70">
        <div className="flex size-20 items-center justify-center rounded-2xl border border-white/80 bg-white/80 shadow-sm transition-transform duration-200 group-hover:scale-105">
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.4"
            className="size-9 text-teal-700"
          >
            <path d="M6 4h12a2 2 0 0 1 2 2v14H4V6a2 2 0 0 1 2-2Z" />
            <path d="M9 4V2h6v2M8 10h8M8 14h8M8 18h5" />
          </svg>
        </div>

        <span className="absolute left-4 top-4 rounded-full border border-teal-100 bg-white/90 px-3 py-1 text-xs font-semibold text-teal-800 shadow-sm">
          {LIBELLES_CATEGORIE[produit.category]}
        </span>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <h2 className="mb-2 text-base font-semibold leading-snug text-zinc-900 transition-colors group-hover:text-teal-800">
          {produit.name}
        </h2>

        <p className="text-sm text-zinc-500">{produit.saleFormat}</p>

        <div className="mt-auto flex items-end justify-between gap-3 border-t border-zinc-100 pt-5">
          <div>
            <p className="mb-1 text-xs font-medium text-zinc-500">Prix</p>
            <p className="flex flex-col">
              <span>
                <span className="text-xl font-bold tracking-tight text-teal-800">{prix.avantTaxes}</span>
                <span className="text-sm text-zinc-600"> avant taxes</span>
              </span>
              <span className="text-sm text-zinc-700">{prix.taxesIncluses} taxes incluses</span>
            </p>
          </div>

          {/* Écrit en toutes lettres : la couleur seule ne suffit pas (US-01 critère 2, ENF-10). */}
          {indisponible ? (
            <span className="rounded-full bg-zinc-100 px-3 py-1.5 text-xs font-semibold text-zinc-600">Indisponible</span>
          ) : (
            <span className="rounded-full bg-teal-50 px-3 py-1.5 text-xs font-semibold text-teal-800">Disponible</span>
          )}
        </div>
      </div>
    </Link>
  );
}
