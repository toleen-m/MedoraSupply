"use client";

// Bouton « Annuler la commande » (US-15) : affiché seulement pour une commande PENDING.
// Seul l'identifiant part dans le formulaire ; le serveur revérifie le rôle ADMIN et le statut.

import { useActionState } from "react";
import { annulerCommandeAdminAction, type EtatAnnulationAdmin } from "@/app/actions/admin";

export function BoutonAnnulerCommande({ orderId }: { orderId: string }) {
  const [etat, action, enCours] = useActionState<EtatAnnulationAdmin, FormData>(annulerCommandeAdminAction, null);

  return (
    <form action={action} className="flex flex-col gap-2">
      <input type="hidden" name="orderId" value={orderId} />
      <button
        type="submit"
        disabled={enCours}
        className="w-fit rounded-md bg-red-700 px-4 py-2 font-medium text-white hover:bg-red-800 disabled:opacity-60"
      >
        {enCours ? "Annulation…" : "Annuler la commande"}
      </button>
      <p className="text-xs text-zinc-600">Le stock réservé sera rendu au catalogue.</p>
      <p aria-live="polite" className="text-sm text-red-700">
        {etat?.message}
      </p>
    </form>
  );
}
