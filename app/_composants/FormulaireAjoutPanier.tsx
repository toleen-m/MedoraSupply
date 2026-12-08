"use client";

// Formulaire « Ajouter au panier » (US-06, critères 1 et 4), placé sur la page de détail d'un produit.
// Seuls productId et quantite sont envoyés : le prix est relu dans la base par le serveur (RM-08).
// Les limites min/max du champ aident l'utilisateur ; la vraie vérification est faite côté serveur (RM-02, RM-26).
// Le montant affiché (prix unitaire × quantité, US-05 critère 2) sert seulement à l'affichage.

import { useActionState, useState } from "react";
import { ajouterAuPanierAction, type EtatPanier } from "@/app/actions/panier";
import { formaterMontant } from "@/lib/services/format";
import { QUANTITE_MAX } from "@/lib/validation/panier";

type Props = {
  productId: string;
  priceCents: number;
  stock: number;
};

export function FormulaireAjoutPanier({ productId, priceCents, stock }: Props) {
  const [etat, action, enCours] = useActionState<EtatPanier, FormData>(ajouterAuPanierAction, null);
  const [saisie, setSaisie] = useState("1");

  if (stock === 0) {
    return <p className="font-medium text-zinc-800">Ce produit est indisponible pour le moment.</p>;
  }

  const maximum = Math.min(QUANTITE_MAX, stock);
  const quantite = Number(saisie);
  const quantiteValide = Number.isInteger(quantite) && quantite >= 1 && quantite <= maximum;

  return (
    <form action={action} className="flex flex-col gap-3">
      <input type="hidden" name="productId" value={productId} />
      <div className="flex flex-wrap items-end gap-3">
        <div className="flex flex-col gap-1">
          <label htmlFor={`quantite-${productId}`} className="text-sm font-medium">
            Quantité
          </label>
          <input
            id={`quantite-${productId}`}
            name="quantite"
            type="number"
            inputMode="numeric"
            min={1}
            max={maximum}
            step={1}
            value={saisie}
            onChange={(e) => setSaisie(e.target.value)}
            required
            className="w-24 rounded-md border border-zinc-300 bg-white px-3 py-2"
          />
        </div>
        <button
          type="submit"
          disabled={enCours}
          className="rounded-md bg-teal-700 px-4 py-2 font-medium text-white hover:bg-teal-800 disabled:opacity-60"
        >
          {enCours ? "Ajout…" : "Ajouter au panier"}
        </button>
      </div>

      <p className="text-sm text-zinc-700">
        {quantiteValide ? (
          <>
            {formaterMontant(priceCents)} × {quantite} ={" "}
            <span className="font-semibold text-zinc-900">{formaterMontant(priceCents * quantite)}</span>
            <span className="text-zinc-600"> (avant taxes)</span>
          </>
        ) : (
          `Choisissez une quantité entre 1 et ${maximum}.`
        )}
      </p>

      {/* aria-live : le message est lu par les lecteurs d'écran (ENF-10). */}
      <p aria-live="polite" className={etat?.ok ? "text-sm text-teal-800" : "text-sm text-red-700"}>
        {etat?.message}
      </p>
    </form>
  );
}
