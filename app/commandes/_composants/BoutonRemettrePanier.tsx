"use client";

// Bouton « Remettre les articles dans le panier » d'une commande annulée ou expirée.
// Seul l'identifiant part dans le formulaire : le serveur relit la commande (propriétaire, statut) et ses produits.
// Le bouton est désactivé pendant l'envoi ; en cas de succès, le serveur redirige vers le panier.

import { useActionState } from "react";
import { remettreAuPanierAction, type EtatCommande } from "@/app/actions/commande";

export function BoutonRemettrePanier({ orderId }: { orderId: string }) {
  const [etat, action, enCours] = useActionState<EtatCommande, FormData>(remettreAuPanierAction, null);

  return (
    <form action={action} className="mt-3 flex flex-col gap-2">
      <input type="hidden" name="orderId" value={orderId} />
      <button
        type="submit"
        disabled={enCours}
        className="w-fit rounded-md bg-teal-700 px-4 py-2 font-medium text-white hover:bg-teal-800 disabled:opacity-60"
      >
        {enCours ? "Remise dans le panier…" : "Remettre les articles dans le panier"}
      </button>
      {/* aria-live : le message d'erreur est lu par les lecteurs d'écran (ENF-10). */}
      <p aria-live="polite" className="text-sm text-red-700">
        {etat?.message}
      </p>
    </form>
  );
}
