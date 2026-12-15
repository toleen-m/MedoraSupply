"use client";

// Formulaire « Ajouter au panier » (US-06, critères 1 et 4), placé sur la page de détail d'un produit.
// Seuls productId et quantite sont envoyés : le prix est relu dans la base par le serveur (RM-08).
// Les limites min/max du champ aident l'utilisateur ; la vraie vérification est faite côté serveur (RM-02, RM-26).
// Le montant affiché (prix unitaire × quantité, US-05 critère 2) sert seulement à l'affichage.
// Visiteur (connecte = false) : il choisit la quantité et voit le total, mais le bouton ouvre la
// connexion Clerk au lieu d'envoyer le formulaire (RM-01). L'action serveur vérifie aussi la connexion.

import { useActionState, useState } from "react";
import { SignInButton } from "@clerk/nextjs";
import { ajouterAuPanierAction, type EtatPanier } from "@/app/actions/panier";
import { formaterMontant } from "@/lib/services/format";
import { calculerTaxes } from "@/lib/taxes";
import { QUANTITE_MAX } from "@/lib/validation/panier";

type Props = {
  productId: string;
  priceCents: number;
  stock: number;
  /** false pour un visiteur : le bouton demande de se connecter. */
  connecte?: boolean;
};

const CLASSE_BOUTON =
  "rounded-md bg-teal-700 px-4 py-2 font-medium text-white hover:bg-teal-800 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700";

export function FormulaireAjoutPanier({ productId, priceCents, stock, connecte = true }: Props) {
  const [etat, action, enCours] = useActionState<EtatPanier, FormData>(ajouterAuPanierAction, null);
  const [saisie, setSaisie] = useState("1");

  if (stock === 0) {
    return <p className="font-medium text-zinc-800">Ce produit est indisponible pour le moment.</p>;
  }

  const maximum = Math.min(QUANTITE_MAX, stock);
  const quantite = Number(saisie);
  const quantiteValide = Number.isInteger(quantite) && quantite >= 1 && quantite <= maximum;
  // Même calcul que le panier (RM-06), sur le montant de la ligne. Affichage seulement : le serveur recalcule (RM-08).
  const taxes = quantiteValide ? calculerTaxes(priceCents * quantite) : null;

  return (
    <form
      action={action}
      // Visiteur : Entrée dans le champ ne doit pas envoyer le formulaire.
      onSubmit={connecte ? undefined : (e) => e.preventDefault()}
      className="flex flex-col gap-3"
    >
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
        {connecte ? (
          <button type="submit" disabled={enCours} className={CLASSE_BOUTON}>
            {enCours ? "Ajout…" : "Ajouter au panier"}
          </button>
        ) : (
          <SignInButton>
            <button type="button" className={CLASSE_BOUTON}>
              Ajouter au panier
            </button>
          </SignInButton>
        )}
      </div>

      {taxes ? (
        <div className="text-sm text-zinc-700">
          <p>
            {formaterMontant(priceCents)} × {quantite} ={" "}
            <span className="font-semibold text-zinc-900">{formaterMontant(taxes.base)}</span>
            <span className="text-zinc-600"> (avant taxes)</span>
          </p>
          <p className="mt-1">
            <span className="font-semibold text-zinc-900">{formaterMontant(taxes.total)}</span>
            <span className="text-zinc-600">
              {" "}
              après taxes (TPS : {formaterMontant(taxes.tps)} · TVQ : {formaterMontant(taxes.tvq)})
            </span>
          </p>
        </div>
      ) : (
        <p className="text-sm text-zinc-700">{`Choisissez une quantité entre 1 et ${maximum}.`}</p>
      )}

      {!connecte && (
        <p className="text-sm text-zinc-600">
          Un compte est nécessaire pour ajouter ce produit au panier et passer commande.
        </p>
      )}

      {/* aria-live : le message est lu par les lecteurs d'écran (ENF-10). */}
      <p aria-live="polite" className={etat?.ok ? "text-sm text-teal-800" : "text-sm text-red-700"}>
        {etat?.message}
      </p>
    </form>
  );
}
