import { describe, expect, it } from "vitest";
import { formaterDate, formaterHeure, formaterMontant, LIBELLES_CATEGORIE, LIBELLES_STATUT_COMMANDE } from "./format";

// Intl (fr-CA) met une espace insécable ( ) avant « $ » et entre les milliers.
const NBSP = " ";

describe("formaterMontant", () => {
  it("1299 cents -> 12,99 $", () => {
    expect(formaterMontant(1299)).toBe(`12,99${NBSP}$`);
  });

  it("0 cent -> 0,00 $", () => {
    expect(formaterMontant(0)).toBe(`0,00${NBSP}$`);
  });

  it("123456 cents -> 1 234,56 $ (séparateur de milliers)", () => {
    expect(formaterMontant(123456)).toBe(`1${NBSP}234,56${NBSP}$`);
  });

  it("1494 cents -> 14,94 $ (total de l'exemple 1 du cahier)", () => {
    expect(formaterMontant(1494)).toBe(`14,94${NBSP}$`);
  });
});

describe("LIBELLES_CATEGORIE", () => {
  it("donne un libellé français à chaque catégorie", () => {
    expect(LIBELLES_CATEGORIE.SOINS_ET_PANSEMENTS).toBe("Soins et pansements");
    expect(Object.keys(LIBELLES_CATEGORIE)).toHaveLength(5);
  });
});

describe("formaterHeure et formaterDate (heure du Québec)", () => {
  // \s couvre aussi les espaces insécables qu'Intl peut utiliser.
  const espaces = (texte: string) => texte.replace(/\s/g, " ");
  const date = new Date("2026-12-08T15:30:00Z"); // 15 h 30 UTC = 10 h 30 à Montréal (heure normale de l'Est)

  it("affiche l'heure de Montréal, pas celle du serveur", () => {
    expect(espaces(formaterHeure(date))).toBe("10 h 30");
  });

  it("affiche la date en français", () => {
    expect(espaces(formaterDate(date))).toBe("8 décembre 2026 à 10 h 30");
  });

  it("libellé de chaque statut de commande", () => {
    expect(LIBELLES_STATUT_COMMANDE.PENDING).toBe("En attente de paiement");
    expect(LIBELLES_STATUT_COMMANDE.PAID).toBe("Payée");
  });
});
