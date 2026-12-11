// Service des fournitures pour l'administrateur (US-14, RM-15) : chiffres de stock et ajout d'un produit.
// Appelé seulement après exigerAdmin() / un rôle ADMIN vérifié sur le serveur (ENF-03).

import type { ProductCategory } from "@/app/generated/prisma/enums";
import { prisma } from "@/lib/prisma";

export type ChiffresProduit = {
  /** Unités dans les commandes PENDING dont la réservation est encore active (RM-21). */
  reserve: number;
  /** Unités dans les commandes PAID. */
  vendu: number;
};

/**
 * Pour chaque produit demandé : unités réservées en ce moment et unités vendues.
 * Rappel : Product.stock est le stock DISPONIBLE ; les unités réservées en sont déjà retirées (RM-21).
 * Deux requêtes groupBy, quel que soit le nombre de produits. Un produit sans commande vaut 0 et 0.
 */
export async function chiffresProduits(
  productIds: string[],
  maintenant: Date = new Date(),
): Promise<Map<string, ChiffresProduit>> {
  const chiffres = new Map<string, ChiffresProduit>(productIds.map((id) => [id, { reserve: 0, vendu: 0 }]));
  if (productIds.length === 0) return chiffres;

  const [reserves, vendus] = await Promise.all([
    prisma.orderItem.groupBy({
      by: ["productId"],
      where: { productId: { in: productIds }, order: { status: "PENDING", reservedUntil: { gt: maintenant } } },
      _sum: { quantite: true },
    }),
    prisma.orderItem.groupBy({
      by: ["productId"],
      where: { productId: { in: productIds }, order: { status: "PAID" } },
      _sum: { quantite: true },
    }),
  ]);

  for (const ligne of reserves) {
    const produit = ligne.productId ? chiffres.get(ligne.productId) : undefined;
    if (produit) produit.reserve = ligne._sum.quantite ?? 0;
  }
  for (const ligne of vendus) {
    const produit = ligne.productId ? chiffres.get(ligne.productId) : undefined;
    if (produit) produit.vendu = ligne._sum.quantite ?? 0;
  }
  return chiffres;
}

export type NouveauProduit = {
  name: string;
  description: string;
  category: ProductCategory;
  priceCents: number;
  saleFormat: string;
  stock: number;
  imageUrl: string | null;
};

/** Ajoute un produit actif au catalogue ; retourne son identifiant. Les données arrivent déjà validées (Zod). */
export async function creerProduit(donnees: NouveauProduit): Promise<string> {
  const produit = await prisma.product.create({
    data: {
      name: donnees.name,
      description: donnees.description,
      category: donnees.category,
      priceCents: donnees.priceCents,
      saleFormat: donnees.saleFormat,
      stock: donnees.stock,
      imageUrl: donnees.imageUrl,
      isActive: true,
    },
    select: { id: true },
  });
  return produit.id;
}
