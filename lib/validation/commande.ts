// Identifiant d'une commande dans l'adresse : /commandes/{id} (A3).
// On part de unknown : n'importe qui peut taper n'importe quoi. Invalide -> page « introuvable », jamais une erreur 500.

import { z } from "zod";

export const commandeIdSchema = z.string().trim().min(1).max(100);

// Identifiant d'une session Stripe Checkout : « cs_ » suivi de lettres, chiffres ou « _ » (ex. cs_test_a1B2c3).
export const sessionIdSchema = z
  .string()
  .trim()
  .max(255)
  .regex(/^cs_[A-Za-z0-9_]+$/);

// Page /paiement/succes?session_id=cs_... (B2) : Stripe y remplace {CHECKOUT_SESSION_ID} par la vraie session.
export const retourSuccesParamsSchema = z.object({ session_id: sessionIdSchema });

// Page /paiement/annule?commande=<id> (B2) : le client a quitté la page de paiement de Stripe.
export const retourAnnuleParamsSchema = z.object({ commande: commandeIdSchema });

// Paramètres de retour de Stripe : /commandes/{id}?paiement=annule&session_id=...
// Valeur invalide -> ignorée (undefined), jamais une erreur.
// session_id n'est jamais utilisé pour vérifier le paiement : seul le webhook signé fait foi (RM-11).
export const retourStripeParamsSchema = z.object({
  paiement: z.literal("annule").optional().catch(undefined),
  session_id: z.string().min(1).optional().catch(undefined),
});
