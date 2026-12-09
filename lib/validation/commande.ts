// Identifiant d'une commande dans l'adresse : /commandes/{id} (A3).
// On part de unknown : n'importe qui peut taper n'importe quoi. Invalide -> page « introuvable », jamais une erreur 500.

import { z } from "zod";

export const commandeIdSchema = z.string().trim().min(1).max(100);

// Paramètres de retour de Stripe : /commandes/{id}?paiement=annule&session_id=...
// Valeur invalide -> ignorée (undefined), jamais une erreur.
// session_id n'est jamais utilisé pour vérifier le paiement : seul le webhook signé fait foi (RM-11).
export const retourStripeParamsSchema = z.object({
  paiement: z.literal("annule").optional().catch(undefined),
  session_id: z.string().min(1).optional().catch(undefined),
});
