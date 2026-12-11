
// Grille des produits (US-01) : composant serveur asynchrone, affiché dans <Suspense>.

import Link from "next/link";
import { listerProduits } from "@/lib/services/catalogue";
import type { RechercheCatalogue } from "@/lib/validation/catalogue";
import { CarteProduit } from "./CarteProduit";

type Props = {
  recherche: RechercheCatalogue;
};

/** Adresse d'une autre page en gardant la recherche et la catégorie. */
function lienPage(recherche: RechercheCatalogue, page: number) {
  const params = new URLSearchParams();
  if (recherche.q) params.set("q", recherche.q);
  if (recherche.categorie) params.set("categorie", recherche.categorie);
  if (page > 1) params.set("page", String(page));
  const texte = params.toString();
  return texte ? `/?${texte}` : "/";
}

export async function GrilleProduits({ recherche }: Props) {
  const { produits, total, page, nbPages } = await listerProduits(recherche);

  // État vide (US-02, critère 2).
  if (total === 0) {
    return (
      <div className="rounded-2xl border border-teal-100 bg-white px-6 py-14 text-center shadow-sm">
        <div className="mx-auto mb-4 flex size-14 items-center justify-center rounded-full bg-teal-50 text-teal-700">
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            className="size-7"
          >
            <circle cx="11" cy="11" r="7" />
            <path d="m16 16 4 4M8 11h6" />
          </svg>
        </div>
        <h2 className="mb-2 text-lg font-semibold text-zinc-900">
          Aucun produit trouvé
        </h2>
        <p className="mb-5 text-sm text-zinc-500">
          Aucun produit ne correspond à votre recherche. Essayez un autre terme ou une autre catégorie.
        </p>
        <Link
          href="/"
          className="inline-flex rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-teal-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
        >
          Voir tout le catalogue
        </Link>
      </div>
    );
  }

  return (
    <>
      <div className="mb-5 flex items-center justify-between">
        <p className="text-sm text-zinc-600" aria-live="polite">
          <span className="font-semibold text-zinc-900">{total}</span>{" "}
          produit{total > 1 ? "s" : ""} disponible{total > 1 ? "s" : ""}
        </p>
      </div>

      <ul className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {produits.map((produit) => (
          <li key={produit.id} className="min-w-0">
            <CarteProduit produit={produit} />
          </li>
        ))}
      </ul>

      {nbPages > 1 && (
        <nav
          aria-label="Pagination"
          className="mt-10 flex items-center justify-center gap-5 border-t border-zinc-200 pt-6"
        >
          {page > 1 ? (
            <Link
              href={lienPage(recherche, page - 1)}
              className="rounded-lg border border-zinc-200 bg-white px-4 py-2 text-sm font-medium text-teal-800 transition-colors hover:border-teal-300 hover:bg-teal-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
            >
              Précédent
            </Link>
          ) : (
            <span />
          )}

          <span className="text-sm text-zinc-600">
            Page <span className="font-semibold text-zinc-900">{page}</span> sur{" "}
            <span className="font-semibold text-zinc-900">{nbPages}</span>
          </span>

          {page < nbPages ? (
            <Link
              href={lienPage(recherche, page + 1)}
              className="rounded-lg border border-zinc-200 bg-white px-4 py-2 text-sm font-medium text-teal-800 transition-colors hover:border-teal-300 hover:bg-teal-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
            >
              Suivant
            </Link>
          ) : (
            <span />
          )}
        </nav>
      )}
    </>
  );
}
