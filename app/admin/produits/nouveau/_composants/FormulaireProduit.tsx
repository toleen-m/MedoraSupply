"use client";

// Formulaire d'ajout d'une fourniture (US-14). La validation qui compte est sur le serveur (Zod, ajouterProduitAction) ;
// les attributs HTML (required, maxLength) aident seulement le navigateur.
// Accessibilité (ENF-10) : une <label> par champ, le message d'erreur relié au champ (aria-describedby, aria-invalid).

import { useActionState } from "react";
import { ajouterProduitAction, type EtatNouveauProduit } from "@/app/actions/admin";
import { LIBELLES_CATEGORIE } from "@/lib/services/format";
import type { ChampProduit } from "@/lib/validation/admin";

const CLASSE_CHAMP =
  "w-full rounded-md border border-zinc-300 bg-white px-3 py-2 aria-[invalid=true]:border-red-700 focus-visible:outline-2 focus-visible:outline-teal-700";

export function FormulaireProduit() {
  const [etat, action, enCours] = useActionState<EtatNouveauProduit, FormData>(ajouterProduitAction, null);
  const valeurs = etat?.valeurs ?? {};

  /** Attributs communs : nom, valeur saisie (réaffichée après une erreur), erreur reliée au champ. */
  function attributs(champ: ChampProduit) {
    const erreur = etat?.erreurs?.[champ];
    return {
      id: champ,
      name: champ,
      defaultValue: valeurs[champ] ?? "",
      "aria-invalid": erreur ? true : undefined,
      "aria-describedby": erreur ? `${champ}-erreur` : `${champ}-aide`,
    } as const;
  }

  function erreur(champ: ChampProduit) {
    const message = etat?.erreurs?.[champ];
    return message ? (
      <p id={`${champ}-erreur`} className="text-sm text-red-700">
        {message}
      </p>
    ) : null;
  }

  return (
    // key : après une erreur, les champs reprennent les valeurs renvoyées par le serveur.
    <form key={JSON.stringify(valeurs)} action={action} className="flex flex-col gap-5 rounded-lg border border-zinc-200 bg-white p-6" noValidate>
      {etat?.message && (
        <p role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-800">
          {etat.message}
        </p>
      )}

      <div className="flex flex-col gap-1">
        <label htmlFor="name" className="font-medium">Nom</label>
        <input type="text" required maxLength={100} className={CLASSE_CHAMP} {...attributs("name")} />
        <p id="name-aide" className="sr-only">Entre 2 et 100 caractères.</p>
        {erreur("name")}
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="description" className="font-medium">Description</label>
        <textarea rows={4} required maxLength={1000} className={CLASSE_CHAMP} {...attributs("description")} />
        <p id="description-aide" className="text-sm text-zinc-600">Entre 10 et 1000 caractères.</p>
        {erreur("description")}
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="category" className="font-medium">Catégorie</label>
        <select required className={CLASSE_CHAMP} {...attributs("category")}>
          <option value="">Choisir une catégorie</option>
          {Object.entries(LIBELLES_CATEGORIE).map(([valeur, libelle]) => (
            <option key={valeur} value={valeur}>
              {libelle}
            </option>
          ))}
        </select>
        <p id="category-aide" className="sr-only">Obligatoire.</p>
        {erreur("category")}
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div className="flex flex-col gap-1">
          <label htmlFor="prix" className="font-medium">Prix unitaire avant taxes ($)</label>
          <input type="text" inputMode="decimal" required placeholder="12,99" className={CLASSE_CHAMP} {...attributs("prix")} />
          <p id="prix-aide" className="text-sm text-zinc-600">En dollars, par exemple 12,99.</p>
          {erreur("prix")}
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor="stock" className="font-medium">Stock disponible</label>
          <input type="text" inputMode="numeric" required placeholder="100" className={CLASSE_CHAMP} {...attributs("stock")} />
          <p id="stock-aide" className="text-sm text-zinc-600">Nombre entier (0 ou plus).</p>
          {erreur("stock")}
        </div>
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="saleFormat" className="font-medium">Format de vente</label>
        <input type="text" required maxLength={100} placeholder="Boîte de 100 gants" className={CLASSE_CHAMP} {...attributs("saleFormat")} />
        <p id="saleFormat-aide" className="text-sm text-zinc-600">Ce que contient une unité : boîte, flacon, paquet…</p>
        {erreur("saleFormat")}
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="imageUrl" className="font-medium">Image (facultatif)</label>
        <input type="text" maxLength={200} placeholder="/produits/gants.jpg" className={CLASSE_CHAMP} {...attributs("imageUrl")} />
        <p id="imageUrl-aide" className="text-sm text-zinc-600">
          Chemin d&apos;une image déposée dans public/produits/ (jpg, jpeg, png ou webp). Laisser vide : la catégorie est affichée.
        </p>
        {erreur("imageUrl")}
      </div>

      <button
        type="submit"
        disabled={enCours}
        className="self-start rounded-md bg-teal-700 px-4 py-2 font-medium text-white hover:bg-teal-800 disabled:opacity-60"
      >
        {enCours ? "Enregistrement…" : "Ajouter la fourniture"}
      </button>
    </form>
  );
}
