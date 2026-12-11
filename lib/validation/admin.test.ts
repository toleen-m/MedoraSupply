import { describe, expect, it } from "vitest";
import { dollarsEnCents, filtreCommandesAdminSchema, nouveauProduitSchema } from "./admin";

const filtre = (params: unknown) => filtreCommandesAdminSchema.parse(params);

describe("filtreCommandesAdminSchema", () => {
  it.each(["PENDING", "PAID", "CANCELED", "REFUNDED"])("statut %s -> accepté", (statut) => {
    expect(filtre({ statut })).toEqual({ statut });
  });

  it("aucun filtre -> statut undefined (toutes les commandes)", () => {
    expect(filtre({}).statut).toBeUndefined();
  });

  it.each(["PIZZA", "paid", "", ["PAID", "PENDING"], 42, null])("valeur invalide %j -> ignorée", (statut) => {
    expect(filtre({ statut }).statut).toBeUndefined();
  });
});

describe("dollarsEnCents", () => {
  it.each([
    ["12,99", 1299],
    ["12.99", 1299],
    ["12", 1200],
    ["12,5", 1250],
    ["0,05", 5],
    ["999999,99", 99_999_999],
  ])("%s -> %i cents", (texte, cents) => {
    expect(dollarsEnCents(texte)).toBe(cents);
  });

  it.each(["", "abc", "12,999", "-5", "1 299", "12,", ",99", "1e3", "1234567"])("%j -> null", (texte) => {
    expect(dollarsEnCents(texte)).toBeNull();
  });
});

describe("nouveauProduitSchema", () => {
  const valide = {
    name: "  Gants nitrile  ",
    description: "Boîte de 100 gants médicaux en nitrile.",
    category: "PROTECTION",
    prix: "12,99",
    saleFormat: "Boîte de 100 gants",
    stock: "50",
    imageUrl: "/produits/gants-nitrile.jpg",
  };

  it("formulaire valide -> prix en cents, stock entier, textes sans espaces autour", () => {
    expect(nouveauProduitSchema.parse(valide)).toEqual({
      name: "Gants nitrile",
      description: "Boîte de 100 gants médicaux en nitrile.",
      category: "PROTECTION",
      prix: 1299,
      saleFormat: "Boîte de 100 gants",
      stock: 50,
      imageUrl: "/produits/gants-nitrile.jpg",
    });
  });

  it("image vide ou absente -> null / undefined (champ facultatif)", () => {
    expect(nouveauProduitSchema.parse({ ...valide, imageUrl: "" }).imageUrl).toBeNull();
    expect(nouveauProduitSchema.parse({ ...valide, imageUrl: undefined }).imageUrl).toBeUndefined();
  });

  it.each([
    ["prix", "0"],
    ["prix", "12,999"],
    ["prix", "100000,01"],
    ["prix", "douze"],
    ["stock", "-1"],
    ["stock", "2,5"],
    ["stock", "1000001"],
    ["category", "PIZZA"],
    ["name", "A"],
    ["description", "court"],
    ["imageUrl", "https://exemple.com/gants.jpg"],
    ["imageUrl", "/produits/../secret.jpg"],
    ["imageUrl", "/produits/gants.svg"],
  ])("%s = %j -> refusé, erreur sur ce champ", (champ, valeur) => {
    const resultat = nouveauProduitSchema.safeParse({ ...valide, [champ]: valeur });
    expect(resultat.success).toBe(false);
    expect(resultat.error?.issues[0].path).toEqual([champ]);
  });

  it("stock 0 -> accepté (produit affiché « Indisponible »)", () => {
    expect(nouveauProduitSchema.parse({ ...valide, stock: "0" }).stock).toBe(0);
  });

  it("champ inattendu (ex. isActive, id) -> refusé (pas d'assignation de masse)", () => {
    expect(nouveauProduitSchema.safeParse({ ...valide, isActive: "false" }).success).toBe(false);
    expect(nouveauProduitSchema.safeParse({ ...valide, id: "x" }).success).toBe(false);
  });
});
