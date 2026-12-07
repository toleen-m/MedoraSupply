import { describe, expect, it } from "vitest";
import { rechercheCatalogueSchema } from "./catalogue";

const lire = (params: unknown) => rechercheCatalogueSchema.parse(params);

describe("rechercheCatalogueSchema", () => {
  it("aucun paramètre -> page 1, sans filtre", () => {
    expect(lire({})).toEqual({ page: 1 });
  });

  it("paramètres valides -> conservés", () => {
    expect(lire({ q: "gants", categorie: "PROTECTION", page: "2" })).toEqual({
      q: "gants",
      categorie: "PROTECTION",
      page: 2,
    });
  });

  it("la recherche est nettoyée des espaces ; vide -> pas de filtre", () => {
    expect(lire({ q: "  gants  " }).q).toBe("gants");
    expect(lire({ q: "   " }).q).toBeUndefined();
  });

  it("recherche trop longue -> ignorée", () => {
    expect(lire({ q: "a".repeat(101) }).q).toBeUndefined();
  });

  it("catégorie inconnue -> ignorée", () => {
    expect(lire({ categorie: "PIZZA" }).categorie).toBeUndefined();
  });

  it.each(["abc", "0", "-3", "2.5", "99999"])("page invalide %s -> page 1", (page) => {
    expect(lire({ page }).page).toBe(1);
  });

  it("paramètre répété (?q=a&q=b, donc un tableau) -> ignoré", () => {
    expect(lire({ q: ["a", "b"] }).q).toBeUndefined();
  });
});
