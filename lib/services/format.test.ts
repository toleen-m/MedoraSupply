import { describe, expect, it } from "vitest";
import { formaterMontant, LIBELLES_CATEGORIE } from "./format";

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
