// Service admin des commandes (US-15, RM-16) : lecture de TOUTES les commandes, tous clients confondus.
// Aucun filtre par userId ici, donc ces fonctions ne doivent être appelées qu'après exigerAdmin() (ENF-03).
// Pour annuler une commande, on réutilise annulerCommande() de lib/services/commande.ts.

import type { OrderStatus } from "@/app/generated/prisma/enums";
import { prisma } from "@/lib/prisma";
import { annulerCommandesExpirees } from "./commande";

/** Toutes les commandes, de la plus récente à la plus ancienne ; filtrées par statut seulement si demandé. */
export async function listerToutesCommandes(statut?: OrderStatus) {
  await annulerCommandesExpirees();
  return prisma.order.findMany({
    where: statut ? { status: statut } : {},
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      createdAt: true,
      totalCents: true,
      status: true,
      user: { select: { name: true, email: true } },
      _count: { select: { items: true } },
    },
  });
}

/** Une commande avec ses lignes, son client et ses tentatives de paiement ; null si elle n'existe pas. */
export async function lireCommandeAdmin(orderId: string) {
  return prisma.order.findUnique({
    where: { id: orderId },
    select: {
      id: true,
      status: true,
      subtotalCents: true,
      tpsCents: true,
      tvqCents: true,
      totalCents: true,
      reservedUntil: true,
      createdAt: true,
      user: { select: { name: true, email: true } },
      items: {
        orderBy: { productName: "asc" },
        select: { id: true, productName: true, saleFormat: true, unitPriceCents: true, quantite: true },
      },
      payments: {
        orderBy: { createdAt: "asc" },
        select: { id: true, status: true, amountCents: true, createdAt: true },
      },
    },
  });
}
