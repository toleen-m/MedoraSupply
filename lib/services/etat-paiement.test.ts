import { describe, expect, it } from "vitest";
import { choisirEtatPaiement, type EntreeEtatPaiement } from "./etat-paiement";

const base: EntreeEtatPaiement = {
  statut: "PENDING",
  dernierPaiement: null,
  reservationExpiree: false,
  retourStripe: false,
  annuleParClient: false,
};
const etat = (surcharge: Partial<EntreeEtatPaiement>) => choisirEtatPaiement({ ...base, ...surcharge });

describe("choisirEtatPaiement", () => {
  it("PAID -> Paiement confirmé, aucun bouton", () => {
    const r = etat({ statut: "PAID" });
    expect(r.titre).toBe("Paiement confirmé");
    expect(r.peutPayer).toBe(false);
    expect(r.peutActualiser).toBe(false);
  });

  it("PAID reste confirmé malgré paiement=annule, session_id ou paiement FAILED", () => {
    const r = etat({ statut: "PAID", annuleParClient: true, retourStripe: true, dernierPaiement: "FAILED", reservationExpiree: true });
    expect(r.titre).toBe("Paiement confirmé");
    expect(r.peutPayer).toBe(false);
    expect(r.peutActualiser).toBe(false);
  });

  it("REFUNDED -> Commande remboursée, aucun bouton", () => {
    const r = etat({ statut: "REFUNDED", retourStripe: true, annuleParClient: true });
    expect(r.titre).toBe("Commande remboursée");
    expect(r.peutPayer).toBe(false);
    expect(r.peutActualiser).toBe(false);
  });

  it("CANCELED -> Commande annulée, sans bouton Payer", () => {
    const r = etat({ statut: "CANCELED", dernierPaiement: "FAILED", retourStripe: true });
    expect(r.titre).toBe("Commande annulée");
    expect(r.peutPayer).toBe(false);
    expect(r.peutActualiser).toBe(false);
    expect(r.peutRemettreAuPanier).toBe(true);
  });

  it("PAID, REFUNDED et PENDING encore réservée -> jamais de bouton « Remettre dans le panier »", () => {
    expect(etat({ statut: "PAID" }).peutRemettreAuPanier).toBe(false);
    expect(etat({ statut: "REFUNDED" }).peutRemettreAuPanier).toBe(false);
    expect(etat({}).peutRemettreAuPanier).toBe(false);
    expect(etat({ retourStripe: true, reservationExpiree: true }).peutRemettreAuPanier).toBe(false); // vérification en cours
  });

  it("PENDING + réservation expirée -> bouton « Remettre les articles dans le panier », sans bouton Payer", () => {
    const r = etat({ reservationExpiree: true });
    expect(r.message).toBe(
      "La réservation a expiré : cette commande ne peut plus être payée. Remettez ses articles dans votre panier pour la repasser.",
    );
    expect(r.peutPayer).toBe(false);
    expect(r.peutActualiser).toBe(false);
    expect(r.peutRemettreAuPanier).toBe(true);
  });

  it("réservation expirée l'emporte sur FAILED et paiement=annule", () => {
    const r = etat({ reservationExpiree: true, dernierPaiement: "FAILED", annuleParClient: true });
    expect(r.message).toContain("La réservation a expiré");
    expect(r.peutPayer).toBe(false);
    expect(r.peutActualiser).toBe(false);
  });

  it("PENDING + réservation expirée + session_id -> en cours de vérification, jamais confirmé", () => {
    const r = etat({ reservationExpiree: true, retourStripe: true });
    expect(r.titre).toBe("Paiement en cours de vérification");
    expect(r.titre).not.toBe("Paiement confirmé");
    expect(r.peutActualiser).toBe(true);
    expect(r.peutPayer).toBe(false);
  });

  it("PENDING + dernier paiement FAILED -> refus, bouton Payer", () => {
    const r = etat({ dernierPaiement: "FAILED" });
    expect(r.message).toContain("Le paiement n'a pas été accepté");
    expect(r.peutPayer).toBe(true);
    expect(r.peutActualiser).toBe(false);
  });

  it("PENDING + session_id -> en cours de vérification, bouton Actualiser, jamais confirmé", () => {
    const r = etat({ retourStripe: true });
    expect(r.titre).toBe("Paiement en cours de vérification");
    expect(r.titre).not.toBe("Paiement confirmé");
    expect(r.peutActualiser).toBe(true);
    expect(r.peutPayer).toBe(false);
  });

  it("dernier paiement SUCCEEDED mais commande PENDING + session_id -> toujours en vérification, jamais confirmé", () => {
    const r = etat({ dernierPaiement: "SUCCEEDED", retourStripe: true });
    expect(r.titre).toBe("Paiement en cours de vérification");
    expect(r.titre).not.toBe("Paiement confirmé");
  });

  it("session_id l'emporte sur un dernier paiement FAILED : vérification, pas de bouton Payer", () => {
    const r = etat({ dernierPaiement: "FAILED", retourStripe: true });
    expect(r.titre).toBe("Paiement en cours de vérification");
    expect(r.peutActualiser).toBe(true);
    expect(r.peutPayer).toBe(false);
  });

  it("FAILED sans session_id l'emporte sur paiement=annule", () => {
    const r = etat({ dernierPaiement: "FAILED", annuleParClient: true });
    expect(r.message).toContain("Le paiement n'a pas été accepté");
    expect(r.peutPayer).toBe(true);
    expect(r.peutActualiser).toBe(false);
  });

  it("session_id l'emporte sur paiement=annule", () => {
    const r = etat({ retourStripe: true, annuleParClient: true });
    expect(r.titre).toBe("Paiement en cours de vérification");
    expect(r.peutActualiser).toBe(true);
    expect(r.peutPayer).toBe(false);
  });

  it("PENDING + paiement=annule -> non terminé, bouton Payer", () => {
    const r = etat({ annuleParClient: true });
    expect(r.message).toContain("Le paiement n'a pas été terminé");
    expect(r.peutPayer).toBe(true);
    expect(r.peutActualiser).toBe(false);
  });

  it("PENDING + paiement=annule avec heure -> l'heure limite de la réservation, heure de Montréal (B2)", () => {
    const r = etat({ annuleParClient: true, heureReservation: "14 h 35" });
    expect(r.titre).toBe("Paiement non terminé");
    expect(r.message).toContain("réservé jusqu'à 14 h 35 (heure de Montréal)");
    expect(r.peutPayer).toBe(true);
  });

  it("PENDING autrement avec heure -> message de réservation complet d'origine, bouton Payer", () => {
    const r = etat({ heureReservation: "14:35" });
    expect(r.message).toBe(
      "Le stock de vos produits est réservé jusqu'à 14:35. Après cette heure, la commande sera annulée si elle n'est pas payée.",
    );
    expect(r.peutPayer).toBe(true);
    expect(r.peutActualiser).toBe(false);
  });

  it("PENDING autrement sans heure -> message de réservation générique, bouton Payer", () => {
    const r = etat({});
    expect(r.message).toContain("réservé");
    expect(r.peutPayer).toBe(true);
    expect(r.peutActualiser).toBe(false);
  });

  it("PENDING avec dernier paiement PENDING -> état par défaut", () => {
    const r = etat({ dernierPaiement: "PENDING" });
    expect(r.message).toContain("réservé");
    expect(r.peutPayer).toBe(true);
  });

  it("retourne toujours exactement titre, message, peutPayer et peutActualiser", () => {
    expect(Object.keys(etat({})).sort()).toEqual(["message", "peutActualiser", "peutPayer", "peutRemettreAuPanier", "titre"]);
  });
});
