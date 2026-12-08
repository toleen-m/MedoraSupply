import { describe, expect, it } from "vitest";
import { lignePanierSchema, retraitPanierSchema } from "./panier";

// Les valeurs arrivent du FormData : en texte.
const ligne = (quantite: unknown, extra: Record<string, unknown> = {}) =>
  lignePanierSchema.safeParse({ productId: "prod_1", quantite, ...extra });

describe("lignePanierSchema", () => {
  it.each(["1", "99"])("quantité %s -> acceptée et convertie en nombre", (quantite) => {
    const resultat = ligne(quantite);
    expect(resultat.success).toBe(true);
    expect(resultat.data?.quantite).toBe(Number(quantite));
  });

  it.each([
    ["0", "La quantité doit être d'au moins 1."],
    ["100", "La quantité ne peut pas dépasser 99."],
    ["2.5", "La quantité doit être un nombre entier."],
    ["abc", "La quantité doit être un nombre."],
  ])("quantité %s -> refusée avec un message en français", (quantite, message) => {
    const resultat = ligne(quantite);
    expect(resultat.success).toBe(false);
    expect(resultat.error?.issues[0].message).toBe(message);
  });

  it("champ en trop (ex. un prix envoyé par le navigateur) -> refusé (RM-08)", () => {
    const resultat = ligne("2", { priceCents: "1" });
    expect(resultat.success).toBe(false);
    expect(resultat.error?.issues[0].message).toBe("Champ inattendu dans le formulaire.");
  });

  it("produit manquant -> refusé", () => {
    const resultat = lignePanierSchema.safeParse({ productId: "  ", quantite: "1" });
    expect(resultat.success).toBe(false);
    expect(resultat.error?.issues[0].message).toBe("Le produit est obligatoire.");
  });
});

describe("retraitPanierSchema", () => {
  it("seulement productId -> accepté", () => {
    expect(retraitPanierSchema.safeParse({ productId: "prod_1" }).success).toBe(true);
  });

  it("champ en trop (quantite) -> refusé", () => {
    expect(retraitPanierSchema.safeParse({ productId: "prod_1", quantite: "1" }).success).toBe(false);
  });
});
