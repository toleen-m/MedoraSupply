import { describe, expect, it } from "vitest";
import {
  formaterDate,
  formaterHeure,
  formaterMontant,
  LIBELLES_CATEGORIE,
  LIBELLES_STATUT_COMMANDE,
  libellesPrix,
  statutAffiche,
} from "./format";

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

describe("libellesPrix (A5 : prix avant et après taxes)", () => {
  it("12,99 $ -> TPS 0,65 $, TVQ 1,30 $, 14,94 $ taxes incluses (exemple 1 du cahier des charges)", () => {
    expect(libellesPrix(1299)).toEqual({
      avantTaxes: `12,99${NBSP}$`,
      tps: `0,65${NBSP}$`,
      tvq: `1,30${NBSP}$`,
      taxesIncluses: `14,94${NBSP}$`,
    });
  });

  it("34,99 $ (stéthoscope) -> 40,23 $ taxes incluses, arrondi taxe par taxe", () => {
    // TPS 1,7495 -> 1,75 ; TVQ 3,4902... -> 3,49 ; total 34,99 + 1,75 + 3,49 = 40,23.
    expect(libellesPrix(3499).taxesIncluses).toBe(`40,23${NBSP}$`);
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

describe("statutAffiche (liste des commandes)", () => {
  const maintenant = new Date("2026-12-11T15:00:00Z");
  const avant = new Date("2026-12-11T14:30:00Z");
  const apres = new Date("2026-12-11T15:30:00Z");

  it("PENDING avec réservation finie (ou absente) -> affichée CANCELED", () => {
    expect(statutAffiche("PENDING", avant, maintenant)).toBe("CANCELED");
    expect(statutAffiche("PENDING", null, maintenant)).toBe("CANCELED");
  });

  it("PENDING avec réservation en cours -> reste PENDING", () => {
    expect(statutAffiche("PENDING", apres, maintenant)).toBe("PENDING");
  });

  it("PAID, CANCELED, REFUNDED -> inchangés, même si la réservation est finie", () => {
    for (const statut of ["PAID", "CANCELED", "REFUNDED"] as const) {
      expect(statutAffiche(statut, avant, maintenant)).toBe(statut);
    }
  });
});
