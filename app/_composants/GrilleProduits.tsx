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
      <div className="rounded-md border border-zinc-200 bg-white p-8 text-center">
        <p className="mb-4">Aucun produit ne correspond à votre recherche.</p>
        <Link href="/" className="font-medium text-teal-800 underline">
          Voir tout le catalogue
        </Link>
      </div>
    );
  }

  return (
    <>
      <p className="mb-4 text-sm text-zinc-600" aria-live="polite">
        {total} produit{total > 1 ? "s" : ""}
      </p>

      <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {produits.map((produit) => (
          <li key={produit.id}>
            <CarteProduit produit={produit} />
          </li>
        ))}
      </ul>

      {nbPages > 1 && (
        <nav aria-label="Pagination" className="mt-8 flex items-center justify-center gap-4">
          {page > 1 && (
            <Link href={lienPage(recherche, page - 1)} className="font-medium text-teal-800 underline">
              Précédent
            </Link>
          )}
          <span className="text-sm">
            Page {page} sur {nbPages}
          </span>
          {page < nbPages && (
            <Link href={lienPage(recherche, page + 1)} className="font-medium text-teal-800 underline">
              Suivant
            </Link>
          )}
        </nav>
      )}
    </>
  );
}
