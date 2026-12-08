// Filtre de la liste des commandes admin : /admin/commandes?statut=PAID (US-15, A3).
// Les paramètres d'adresse peuvent contenir n'importe quoi : une valeur inconnue (ex. « PIZZA ») est ignorée
// et la liste affiche toutes les commandes, jamais une erreur 500.

import { z } from "zod";
import { OrderStatus } from "@/app/generated/prisma/enums";

export const filtreCommandesAdminSchema = z.object({
  statut: z.enum(OrderStatus).optional().catch(undefined),
});
