"use client";

// Bouton « Passer la commande » (US-08) : aucun champ n'est envoyé, le serveur relit le panier dans la base.
// Le bouton est désactivé pendant l'envoi ; le serveur empêche aussi la double commande (ENF-09).

import { useActionState } from "react";
import { passerCommandeAction, type EtatCommande } from "@/app/actions/commande";

export function BoutonPasserCommande() {
  const [etat, action, enCours] = useActionState<EtatCommande, FormData>(passerCommandeAction, null);

  return (
    <form action={action} className="mt-4 flex flex-col gap-2">
      <button
        type="submit"
        disabled={enCours}
        className="w-full rounded-md bg-teal-700 px-4 py-2 font-medium text-white hover:bg-teal-800 disabled:opacity-60"
      >
        {enCours ? "Création de la commande…" : "Passer la commande et payer"}
      </button>
      <p className="text-xs text-zinc-600">
        Vous serez redirigé vers la page de paiement sécurisée de Stripe. Le stock est réservé pendant 30 minutes.
      </p>
      {/* aria-live : le message d'erreur est lu par les lecteurs d'écran (ENF-10). */}
      <p aria-live="polite" className="text-sm text-red-700">
        {etat?.message}
      </p>
    </form>
  );
}
