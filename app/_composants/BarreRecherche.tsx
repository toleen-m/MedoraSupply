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
    <form
      method="get"
      action="/"
      role="search"
      className="mb-10 flex flex-col gap-5 rounded-2xl border border-teal-100 bg-white p-5 shadow-sm sm:flex-row sm:items-end sm:p-6"
    >
      <div className="flex flex-1 flex-col gap-2">
        <label
          htmlFor="q"
          className="text-sm font-semibold text-zinc-700"
        >
          Rechercher un produit
        </label>
        <input
          id="q"
          name="q"
          type="search"
          defaultValue={q}
          maxLength={100}
          placeholder="Ex. : gants, masques…"
          className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-4 py-3 text-sm text-zinc-900 outline-none transition placeholder:text-zinc-400 hover:border-teal-300 focus:border-teal-600 focus:bg-white focus:ring-4 focus:ring-teal-100"
        />
      </div>

      <div className="flex flex-col gap-2 sm:w-64">
        <label
          htmlFor="categorie"
          className="text-sm font-semibold text-zinc-700"
        >
          Catégorie
        </label>
        <select
          id="categorie"
          name="categorie"
          defaultValue={categorie ?? ""}
          className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-4 py-3 text-sm text-zinc-900 outline-none transition hover:border-teal-300 focus:border-teal-600 focus:bg-white focus:ring-4 focus:ring-teal-100"
        >
          <option value="">Toutes les catégories</option>
          {Object.entries(LIBELLES_CATEGORIE).map(([valeur, libelle]) => (
            <option key={valeur} value={valeur}>
              {libelle}
            </option>
          ))}
        </select>
      </div>

      <button
        type="submit"
        className="rounded-xl bg-teal-700 px-6 py-3 text-sm font-semibold text-white shadow-sm transition-all hover:bg-teal-800 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 sm:min-w-36"
      >
        Rechercher
      </button>
    </form>
  );
}
