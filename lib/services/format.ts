import type { OrderStatus, ProductCategory } from "@/app/generated/prisma/enums";
import { calculerTaxes } from "@/lib/taxes";

const formatCAD = new Intl.NumberFormat("fr-CA", { 
    style: "currency", 
    currency: "CAD" 
});


export function formaterMontant(cents: number): string {
  return formatCAD.format(cents / 100);
}

/**
 * Prix d'une unité de vente, avant et après taxes (A5 : sans abonnement, le catalogue montre les deux prix).
 * Calculé avec la même fonction que le panier (lib/taxes.ts, en cents, arrondi taxe par taxe), à partir du prix
 * lu dans la base. Pour UNE unité : les taxes d'une commande sont calculées sur son sous-total (RM-06).
 */
export function libellesPrix(priceCents: number) {
  const taxes = calculerTaxes(priceCents);
  return {
    avantTaxes: formaterMontant(taxes.base),
    tps: formaterMontant(taxes.tps),
    tvq: formaterMontant(taxes.tvq),
    taxesIncluses: formaterMontant(taxes.total),
  };
}

/**
 * Statut à AFFICHER dans une liste de commandes. Une commande encore PENDING dont la réservation est finie
 * ne peut plus être payée : elle s'affiche « Annulée », comme elle le sera dès que Stripe confirmera
 * l'expiration de sa session. Affichage seulement : le statut enregistré ne change pas ici.
 */
export function statutAffiche(statut: OrderStatus, reservedUntil: Date | null, maintenant: Date): OrderStatus {
  if (statut === "PENDING" && (!reservedUntil || reservedUntil <= maintenant)) return "CANCELED";
  return statut;
}

export const LIBELLES_CATEGORIE: Record<ProductCategory, string> = {
  PROTECTION: "Protection",
  DESINFECTION: "Désinfection",
  SOINS_ET_PANSEMENTS: "Soins et pansements",
  INJECTION: "Injection",
  EQUIPEMENT: "Équipement",
};

export const LIBELLES_STATUT_COMMANDE: Record<OrderStatus, string> = {
  PENDING: "En attente de paiement",
  PAID: "Payée",
  CANCELED: "Annulée",
  REFUNDED: "Remboursée",
};

// Heure du Québec, peu importe le fuseau du serveur (Vercel est en UTC).
const formatHeure = new Intl.DateTimeFormat("fr-CA", { timeZone: "America/Toronto", hour: "2-digit", minute: "2-digit" });
const formatDate = new Intl.DateTimeFormat("fr-CA", { timeZone: "America/Toronto", dateStyle: "long", timeStyle: "short" });

/** Ex. « 15 h 30 ». */
export function formaterHeure(date: Date): string {
  return formatHeure.format(date);
}

/** Ex. « 8 décembre 2026 à 10 h 00 ». */
export function formaterDate(date: Date): string {
  return formatDate.format(date);
}
