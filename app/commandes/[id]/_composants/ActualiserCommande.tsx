"use client";

// Bouton « Actualiser » (US-09) : relit la commande côté serveur pendant que Stripe confirme le paiement.
// Il ne confirme rien lui-même : seul le webhook signé fait passer la commande à PAID (RM-11).

import { useRouter } from "next/navigation";
import { useTransition } from "react";

export function ActualiserCommande() {
  const router = useRouter();
  const [enCours, demarrer] = useTransition();

  return (
    <button
      type="button"
      disabled={enCours}
      onClick={() => demarrer(() => router.refresh())}
      className="mt-3 w-fit rounded-md border border-teal-700 px-4 py-2 font-medium text-teal-800 hover:bg-teal-50 disabled:opacity-60"
    >
      {enCours ? "Actualisation…" : "Actualiser"}
    </button>
  );
}
