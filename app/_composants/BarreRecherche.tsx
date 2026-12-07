// Recherche par nom et filtre par catégorie (US-02).
// Simple formulaire GET : le navigateur met les champs dans l'adresse (/?q=gants&categorie=PROTECTION),
// et la page relit ces paramètres. Aucune action ni JavaScript nécessaire.

import type { ProductCategory } from "@/app/generated/prisma/enums";
import { LIBELLES_CATEGORIE } from "@/lib/services/format";

type Props = {
  q?: string;
  categorie?: ProductCategory;
};

export function BarreRecherche({ q, categorie }: Props) {
  return (
    <form method="get" action="/" role="search" className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end">
      <div className="flex flex-1 flex-col gap-1">
        <label htmlFor="q" className="text-sm font-medium">
          Rechercher un produit
        </label>
        <input
          id="q"
          name="q"
          type="search"
          defaultValue={q}
          maxLength={100}
          placeholder="Ex. : gants, masques…"
          className="rounded-md border border-zinc-300 bg-white px-3 py-2"
        />
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="categorie" className="text-sm font-medium">
          Catégorie
        </label>
        <select
          id="categorie"
          name="categorie"
          defaultValue={categorie ?? ""}
          className="rounded-md border border-zinc-300 bg-white px-3 py-2"
        >
          <option value="">Toutes les catégories</option>
          {Object.entries(LIBELLES_CATEGORIE).map(([valeur, libelle]) => (
            <option key={valeur} value={valeur}>
              {libelle}
            </option>
          ))}
        </select>
      </div>

      <button type="submit" className="rounded-md bg-teal-700 px-4 py-2 font-medium text-white hover:bg-teal-800">
        Rechercher
      </button>
    </form>
  );
}
