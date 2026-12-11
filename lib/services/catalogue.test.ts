import { beforeEach, describe, expect, it, vi } from "vitest";

// Ces tests ne touchent pas la base : le client Prisma est remplacé par une imitation.
const db = vi.hoisted(() => ({ product: { findFirst: vi.fn(), findMany: vi.fn(), count: vi.fn() } }));
vi.mock("@/lib/prisma", () => ({ prisma: db }));

import {
  calculerPagination,
  construireFiltre,
  idsCorrespondants,
  listerProduits,
  obtenirProduit,
  PRODUITS_PAR_PAGE,
  sansAccents,
} from "./catalogue";

beforeEach(() => {
  vi.resetAllMocks();
});

describe("sansAccents", () => {
  it("retire les accents et les majuscules", () => {
    expect(sansAccents("Désinfectant pour les mains")).toBe("desinfectant pour les mains");
    expect(sansAccents("THERMOMÈTRE")).toBe("thermometre");
    expect(sansAccents("Stéthoscope")).toBe("stethoscope");
    expect(sansAccents("Équipement")).toBe("equipement");
    expect(sansAccents("ç à â ê ë î ï ô ù û ü ÿ")).toBe("c a a e e i i o u u u y");
  });

  it("ligatures et espaces en trop", () => {
    expect(sansAccents("Cœur")).toBe("coeur");
    expect(sansAccents("  gants   médicaux ")).toBe("gants medicaux");
  });
});

describe("idsCorrespondants", () => {
  const produits = [
    { id: "p1", name: "Désinfectant pour les mains" },
    { id: "p2", name: "Stéthoscope" },
    { id: "p3", name: "Gants médicaux" },
    { id: "p4", name: "Masques médicaux" },
  ];

  it("sans accent -> trouve le nom accentué", () => {
    expect(idsCorrespondants(produits, "desinfectant")).toEqual(["p1"]);
    expect(idsCorrespondants(produits, "stethoscope")).toEqual(["p2"]);
  });

  it("avec accent, en majuscules ou en partie du mot -> trouve aussi", () => {
    expect(idsCorrespondants(produits, "DÉSINF")).toEqual(["p1"]);
    expect(idsCorrespondants(produits, "Médicaux")).toEqual(["p3", "p4"]);
    expect(idsCorrespondants(produits, "medicaux")).toEqual(["p3", "p4"]);
  });

  it("accent en trop dans la recherche -> trouve quand même", () => {
    expect(idsCorrespondants(produits, "gánts")).toEqual(["p3"]);
  });

  it("aucun nom ne correspond -> liste vide", () => {
    expect(idsCorrespondants(produits, "seringue")).toEqual([]);
  });
});

describe("construireFiltre", () => {
  it("sans recherche -> seulement les produits actifs (RM-22)", () => {
    expect(construireFiltre({})).toEqual({ isActive: true });
  });

  it("avec catégorie et identifiants trouvés -> filtre sur les deux", () => {
    expect(construireFiltre({ categorie: "PROTECTION" }, ["p1", "p2"])).toEqual({
      isActive: true,
      category: "PROTECTION",
      id: { in: ["p1", "p2"] },
    });
  });

  it("recherche sans résultat (liste vide) -> aucun produit, jamais tout le catalogue", () => {
    expect(construireFiltre({}, [])).toEqual({ isActive: true, id: { in: [] } });
  });
});

describe("listerProduits (recherche sans accents, US-02)", () => {
  it("« desinfectant » -> compte et affiche « Désinfectant pour les mains » ; catégorie gardée", async () => {
    db.product.findMany
      .mockResolvedValueOnce([
        { id: "p1", name: "Désinfectant pour les mains" },
        { id: "p2", name: "Lingettes désinfectantes" },
        { id: "p3", name: "Compresses alcoolisées" },
      ]) // candidats : produits actifs de la catégorie
      .mockResolvedValueOnce([{ id: "p1" }, { id: "p2" }]); // page affichée
    db.product.count.mockResolvedValue(2);

    const resultat = await listerProduits({ q: "desinfectant", categorie: "DESINFECTION", page: 1 });

    expect(db.product.findMany.mock.calls[0][0]).toEqual({
      where: { isActive: true, category: "DESINFECTION" },
      select: { id: true, name: true },
    });
    const filtre = { isActive: true, category: "DESINFECTION", id: { in: ["p1", "p2"] } };
    expect(db.product.count).toHaveBeenCalledWith({ where: filtre });
    expect(db.product.findMany.mock.calls[1][0].where).toEqual(filtre);
    expect(resultat.total).toBe(2);
  });

  it("sans recherche -> une seule lecture, pas de liste d'identifiants", async () => {
    db.product.findMany.mockResolvedValue([]);
    db.product.count.mockResolvedValue(0);

    await listerProduits({ page: 1 });

    expect(db.product.findMany).toHaveBeenCalledTimes(1);
    expect(db.product.count).toHaveBeenCalledWith({ where: { isActive: true } });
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
