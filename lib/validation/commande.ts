// Identifiant d'une commande dans l'adresse : /commandes/{id} (A3).
// On part de unknown : n'importe qui peut taper n'importe quoi. Invalide -> page « introuvable », jamais une erreur 500.

import { z } from "zod";

export const commandeIdSchema = z.string().trim().min(1).max(100);
