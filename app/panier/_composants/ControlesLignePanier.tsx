"use client";

// Modifier la quantité ou retirer une ligne du panier (US-06, critères 2 et 3).
// Seuls productId et quantite sont envoyés ; le serveur vérifie le propriétaire du panier et le stock.

import { useActionState } from "react";
import { modifierQuantiteAction, retirerDuPanierAction, type EtatPanier } from "@/app/actions/panier";
import { QUANTITE_MAX } from "@/lib/validation/panier";

type Props = {
  productId: string;
  nom: string;
  quantite: number;
};

export function ControlesLignePanier({ productId, nom, quantite }: Props) {
  const [etatModif, modifier, modifEnCours] = useActionState<EtatPanier, FormData>(modifierQuantiteAction, null);
  const [etatRetrait, retirer, retraitEnCours] = useActionState<EtatPanier, FormData>(retirerDuPanierAction, null);
  // On n'affiche que les erreurs : en cas de succès, la page est rafraîchie avec les nouvelles valeurs.
  const erreur = [etatModif, etatRetrait].find((etat) => etat && !etat.ok)?.message;

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-2">
        <form action={modifier} className="flex items-center gap-2">
          <input type="hidden" name="productId" value={productId} />
          <label htmlFor={`quantite-${productId}`} className="sr-only">
            Quantité de {nom}
          </label>
          <input
            // La clé change avec la quantité enregistrée : le champ reprend la valeur de la base après mise à jour.
            key={quantite}
            id={`quantite-${productId}`}
            name="quantite"
            type="number"
            inputMode="numeric"
            min={1}
            max={QUANTITE_MAX}
            step={1}
            defaultValue={quantite}
            required
            className="w-20 rounded-md border border-zinc-300 bg-white px-2 py-1"
          />
          <button
            type="submit"
            disabled={modifEnCours}
            className="rounded-md px-2 py-1 text-sm font-medium text-teal-800 hover:bg-teal-50 disabled:opacity-60"
          >
            Mettre à jour
          </button>
        </form>

        <form action={retirer}>
          <input type="hidden" name="productId" value={productId} />
          <button
            type="submit"
            disabled={retraitEnCours}
            aria-label={`Retirer ${nom} du panier`}
            className="rounded-md px-2 py-1 text-sm font-medium text-red-700 hover:bg-red-50 disabled:opacity-60"
          >
            Retirer
          </button>
        </form>
      </div>
      <p aria-live="polite" className="text-sm text-red-700">
        {erreur}
      </p>
    </div>
  );
}
