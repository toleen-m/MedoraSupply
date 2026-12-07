// Formulaires du panier (US-06, RM-02, RM-03, RM-26).
// On part de FormData (Object.fromEntries) : tout arrive en texte et n'importe qui peut envoyer n'importe quoi.
// z.strictObject : un champ inattendu (ex. un prix envoyé par le navigateur) est refusé (RM-08).

import { z } from "zod";

/** Quantité maximale d'une ligne de panier (RM-26). */
export const QUANTITE_MAX = 99;

const productId = z
  .string({ error: "Le produit est obligatoire." })
  .trim()
  .min(1, "Le produit est obligatoire.")
  .max(100, "Produit invalide.");

const quantite = z.coerce
  .number({ error: "La quantité doit être un nombre." })
  .int("La quantité doit être un nombre entier.")
  .min(1, "La quantité doit être d'au moins 1.")
  .max(QUANTITE_MAX, `La quantité ne peut pas dépasser ${QUANTITE_MAX}.`);

/** Ajout au panier et modification de la quantité. */
export const lignePanierSchema = z.strictObject(
  { productId, quantite },
  { error: "Champ inattendu dans le formulaire." },
);

/** Retrait d'un produit du panier : seulement l'identifiant du produit. */
export const retraitPanierSchema = z.strictObject(
  { productId },
  { error: "Champ inattendu dans le formulaire." },
);

export type LignePanierEntree = z.infer<typeof lignePanierSchema>;
export type RetraitPanierEntree = z.infer<typeof retraitPanierSchema>;
