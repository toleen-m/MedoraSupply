import { describe, expect, it, vi } from "vitest";

// Ces tests ne touchent pas la base : le client Prisma est remplacé par une imitation.
const db = vi.hoisted(() => ({ product: { findFirst: vi.fn() } }));
vi.mock("@/lib/prisma", () => ({ prisma: db }));

import { calculerPagination, construireFiltre, obtenirProduit, PRODUITS_PAR_PAGE } from "./catalogue";

describe("construireFiltre", () => {
  it("sans recherche -> seulement les produits actifs (RM-22)", () => {
    expect(construireFiltre({})).toEqual({ isActive: true });
  });

  it("avec catégorie et texte -> filtre sur les deux, sans tenir compte des majuscules", () => {
    expect(construireFiltre({ q: "Gants", categorie: "PROTECTION" })).toEqual({
      isActive: true,
      category: "PROTECTION",
      name: { contains: "Gants", mode: "insensitive" },
    });
  });
});

describe("calculerPagination", () => {
  it("aucun produit -> 1 page", () => {
    expect(calculerPagination(0, 1)).toEqual({ page: 1, nbPages: 1, skip: 0 });
  });

  it("14 produits -> 2 pages ; la page 2 saute les 12 premiers", () => {
    expect(PRODUITS_PAR_PAGE).toBe(12);
    expect(calculerPagination(14, 2)).toEqual({ page: 2, nbPages: 2, skip: 12 });
  });

  it("page trop grande -> ramenée à la dernière page", () => {
    expect(calculerPagination(14, 50)).toEqual({ page: 2, nbPages: 2, skip: 12 });
  });
});

describe("obtenirProduit", () => {
  it("cherche seulement parmi les produits actifs (RM-22)", async () => {
    db.product.findFirst.mockResolvedValue(null);
    expect(await obtenirProduit("p1")).toBeNull();
    expect(db.product.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: "p1", isActive: true } }),
    );
  });
});
