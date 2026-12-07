import { describe, expect, it, vi } from "vitest";

// Ces tests ne touchent pas la base : on remplace le client Prisma par un objet vide.
vi.mock("@/lib/prisma", () => ({ prisma: {} }));

import { calculerPagination, construireFiltre, PRODUITS_PAR_PAGE } from "./catalogue";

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
