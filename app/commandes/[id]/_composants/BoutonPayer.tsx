"use client";

// Bouton « Payer » d'une commande PENDING (US-08, US-10) : seul l'identifiant part dans le formulaire.
// Le serveur revérifie le propriétaire, le statut et la réservation, puis redirige vers Stripe Checkout.

import { useActionState } from "react";
import { payerCommandeAction, type EtatCommande } from "@/app/actions/commande";

export function BoutonPayer({ orderId, libelleMontant }: { orderId: string; libelleMontant: string }) {
  const [etat, action, enCours] = useActionState<EtatCommande, FormData>(payerCommandeAction, null);

  return (
    <form action={action} className="mt-3 flex flex-col gap-2">
      <input type="hidden" name="orderId" value={orderId} />
      <button
        type="submit"
        disabled={enCours}
        className="w-fit rounded-md bg-teal-700 px-4 py-2 font-medium text-white hover:bg-teal-800 disabled:opacity-60"
      >
        {enCours ? "Redirection vers le paiement…" : `Payer ${libelleMontant}`}
      </button>
      <p className="text-xs text-zinc-600">Paiement sécurisé par Stripe : vos données de carte ne passent pas par MedoraSupply.</p>
      {/* aria-live : le message d'erreur est lu par les lecteurs d'écran (ENF-10). */}
      <p aria-live="polite" className="text-sm text-red-700">
        {etat?.message}
      </p>
    </form>
  );
}
