import { beforeEach, describe, expect, it, vi } from "vitest";

// Imitations : accès, services, cache et redirection sont remplacés (aucune base, aucun appel à Stripe).
const services = vi.hoisted(() => ({
  creerCommande: vi.fn(),
  compenserEchecPaiement: vi.fn(),
  demarrerPaiement: vi.fn(),
  remettreCommandeAuPanier: vi.fn(),
}));
const redirect = vi.hoisted(() =>
  vi.fn((url: string) => {
    throw new Error(`REDIRECT ${url}`); // comme Next.js : redirect() lance une exception
  }),
);

vi.mock("@/lib/acces", () => ({ exigerUtilisateur: vi.fn(async () => ({ id: "u1", role: "CLIENT" })) }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/navigation", () => ({ redirect }));
vi.mock("@/lib/services/commande", () => ({
  creerCommande: services.creerCommande,
  compenserEchecPaiement: services.compenserEchecPaiement,
  remettreCommandeAuPanier: services.remettreCommandeAuPanier,
}));
vi.mock("@/lib/services/paiement", () => ({ demarrerPaiement: services.demarrerPaiement }));

import { passerCommandeAction, remettreAuPanierAction } from "./commande";

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(console, "error").mockImplementation(() => {});
  services.creerCommande.mockResolvedValue({ ok: true, orderId: "commande_1" });
  services.compenserEchecPaiement.mockResolvedValue(true);
});

describe("passerCommandeAction", () => {
  it("session créée -> redirection vers Stripe, aucune compensation", async () => {
    services.demarrerPaiement.mockResolvedValue({ ok: true, url: "https://checkout.stripe.com/c/pay/cs_test_1" });

    await expect(passerCommandeAction()).rejects.toThrow("REDIRECT https://checkout.stripe.com/c/pay/cs_test_1");
    expect(services.compenserEchecPaiement).not.toHaveBeenCalled();
  });

  it("Stripe échoue -> compensation (commande annulée, panier remis) et message, sans redirection (B1)", async () => {
    services.demarrerPaiement.mockRejectedValue(new Error("Stripe indisponible"));

    const etat = await passerCommandeAction();

    expect(services.compenserEchecPaiement).toHaveBeenCalledWith("u1", "commande_1");
    expect(etat?.message).toContain("Votre commande a été annulée et votre panier a été remis");
    expect(redirect).not.toHaveBeenCalled();
  });

  it("Stripe échoue et rien n'a pu être défait -> page de la commande (bouton « Payer »)", async () => {
    services.demarrerPaiement.mockRejectedValue(new Error("Stripe indisponible"));
    services.compenserEchecPaiement.mockResolvedValue(false);

    await expect(passerCommandeAction()).rejects.toThrow("REDIRECT /commandes/commande_1");
  });

  it("la compensation elle-même échoue -> pas d'erreur 500, page de la commande", async () => {
    services.demarrerPaiement.mockRejectedValue(new Error("Stripe indisponible"));
    services.compenserEchecPaiement.mockRejectedValue(new Error("Base indisponible"));

    await expect(passerCommandeAction()).rejects.toThrow("REDIRECT /commandes/commande_1");
  });

  it("refus prévu par le paiement (pas une erreur) -> pas de compensation, page de la commande", async () => {
    services.demarrerPaiement.mockResolvedValue({ ok: false, message: "Cette commande a été modifiée entre-temps." });

    await expect(passerCommandeAction()).rejects.toThrow("REDIRECT /commandes/commande_1");
    expect(services.compenserEchecPaiement).not.toHaveBeenCalled();
  });

  it("commande refusée (stock) -> message, Stripe n'est pas appelé", async () => {
    services.creerCommande.mockResolvedValue({ ok: false, message: "Stock insuffisant pour « Gants médicaux »." });

    expect(await passerCommandeAction()).toEqual({ message: "Stock insuffisant pour « Gants médicaux »." });
    expect(services.demarrerPaiement).not.toHaveBeenCalled();
  });
});

function formulaire(orderId: string | null) {
  const formData = new FormData();
  if (orderId !== null) formData.set("orderId", orderId);
  return formData;
}

describe("remettreAuPanierAction", () => {
  it("remise réussie -> redirection vers le panier", async () => {
    services.remettreCommandeAuPanier.mockResolvedValue({ ok: true });

    await expect(remettreAuPanierAction(null, formulaire("commande_1"))).rejects.toThrow("REDIRECT /panier");
    expect(services.remettreCommandeAuPanier).toHaveBeenCalledWith("u1", "commande_1"); // l'utilisateur de la session
  });

  it("identifiant absent ou vide -> message, le service n'est pas appelé (Zod)", async () => {
    for (const orderId of [null, "", "   "]) {
      expect(await remettreAuPanierAction(null, formulaire(orderId))).toEqual({ message: "Commande introuvable." });
    }
    expect(services.remettreCommandeAuPanier).not.toHaveBeenCalled();
  });

  it("refus du service -> son message, pas de redirection", async () => {
    services.remettreCommandeAuPanier.mockResolvedValue({ ok: false, message: "Commande introuvable." });

    expect(await remettreAuPanierAction(null, formulaire("commande_1"))).toEqual({ message: "Commande introuvable." });
    expect(redirect).not.toHaveBeenCalled();
  });

  it("erreur de la base -> message, jamais une erreur 500", async () => {
    services.remettreCommandeAuPanier.mockRejectedValue(new Error("Base indisponible"));

    expect(await remettreAuPanierAction(null, formulaire("commande_1"))).toEqual({
      message: "Une erreur est survenue. Veuillez réessayer.",
    });
  });
});
