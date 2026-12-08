// Service du catalogue (US-01, US-02, A2) : seule couche qui lit les produits dans la base.
// Les pages appellent ces fonctions ; elles ne font jamais prisma.product... elles-mêmes.

import type { Prisma } from "@/app/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import type { RechercheCatalogue } from "@/lib/validation/catalogue";

export const PRODUITS_PAR_PAGE = 12;

/** Filtre Prisma : seulement les produits actifs (RM-22), par catégorie et par nom. */
export function construireFiltre({ q, categorie }: Pick<RechercheCatalogue, "q" | "categorie">): Prisma.ProductWhereInput {
  return {
    isActive: true,
    ...(categorie && { category: categorie }),
    ...(q && { name: { contains: q, mode: "insensitive" } }),
  };
}

/** Nombre de pages (au moins 1) et page demandée ramenée dans les limites. */
export function calculerPagination(total: number, pageDemandee: number) {
  const nbPages = Math.max(1, Math.ceil(total / PRODUITS_PAR_PAGE));
  const page = Math.min(Math.max(1, pageDemandee), nbPages);
  return { page, nbPages, skip: (page - 1) * PRODUITS_PAR_PAGE };
}

/** Une page du catalogue, avec le nombre total de produits trouvés. */
export async function listerProduits(recherche: RechercheCatalogue) {
  const where = construireFiltre(recherche);
  const total = await prisma.product.count({ where });
  const { page, nbPages, skip } = calculerPagination(total, recherche.page);

  const produits = await prisma.product.findMany({
    where,
    orderBy: { name: "asc" },
    skip,
    take: PRODUITS_PAR_PAGE,
    // Seulement ce que la carte affiche (la description est pour la page de détail).
    select: {
      id: true,
      name: true,
      category: true,
      priceCents: true,
      saleFormat: true,
      stock: true,
      imageUrl: true,
    },
  });

  return { produits, total, page, nbPages };
}

export type ProduitCatalogue = Awaited<ReturnType<typeof listerProduits>>["produits"][number];

/** Un produit pour sa page de détail (US-05), ou null s'il n'existe pas ou est désactivé (RM-22). */
export async function obtenirProduit(id: string) {
  return prisma.product.findFirst({
    where: { id, isActive: true },
    select: {
      id: true,
      name: true,
      description: true,
      category: true,
      priceCents: true,
      saleFormat: true,
      stock: true,
      imageUrl: true,
    },
  });
}

export type ProduitDetail = NonNullable<Awaited<ReturnType<typeof obtenirProduit>>>;
