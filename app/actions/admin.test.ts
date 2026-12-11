import { beforeEach, describe, expect, it, vi } from "vitest";

// Imitations : accès admin, Prisma, Stripe, cache et service des commandes sont remplacés (aucun appel réseau).
const db = vi.hoisted(() => ({ order: { findUnique: vi.fn() } }));
const sessions = vi.hoisted(() => ({ retrieve: vi.fn(), expire: vi.fn() }));
const annulerCommande = vi.hoisted(() => vi.fn());
const creerProduit = vi.hoisted(() => vi.fn());
// redirect() de Next.js lance une exception : on l'imite pour vérifier qu'elle n'est pas attrapée par l'action.
const redirect = vi.hoisted(() => vi.fn());

vi.mock("@/lib/acces", () => ({ exigerAdmin: vi.fn().mockResolvedValue({ id: "admin_1", role: "ADMIN" }) }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/prisma", () => ({ prisma: db }));
vi.mock("@/lib/stripe", () => ({ stripe: () => ({ checkout: { sessions } }) }));
vi.mock("@/lib/services/commande", () => ({ annulerCommande }));
vi.mock("@/lib/services/admin-produits", () => ({ creerProduit }));
vi.mock("next/navigation", () => ({ redirect }));

import { revalidatePath } from "next/cache";
import { exigerAdmin } from "@/lib/acces";
import { ajouterProduitAction, annulerCommandeAdminAction } from "./admin";

function formulaire(orderId = "commande_1") {
  const formData = new FormData();
  formData.set("orderId", orderId);
  return formData;
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.spyOn(console, "error").mockImplementation(() => {});
  db.order.findUnique.mockResolvedValue({ status: "PENDING", stripeSessionId: "cs_test_1" });
  annulerCommande.mockResolvedValue(true);
  sessions.expire.mockResolvedValue({});
});

describe("annulerCommandeAdminAction", () => {
  it("session Stripe open -> la session est expirée AVANT l'annulation", async () => {
    sessions.retrieve.mockResolvedValue({ id: "cs_test_1", status: "open" });

    expect(await annulerCommandeAdminAction(null, formulaire())).toBeNull();

    expect(sessions.expire).toHaveBeenCalledWith("cs_test_1");
    expect(sessions.expire.mock.invocationCallOrder[0]).toBeLessThan(annulerCommande.mock.invocationCallOrder[0]);
    expect(annulerCommande).toHaveBeenCalledWith("commande_1");
  });

  it("session Stripe complete -> refus, aucune annulation ni expiration", async () => {
    sessions.retrieve.mockResolvedValue({ id: "cs_test_1", status: "complete" });

    expect(await annulerCommandeAdminAction(null, formulaire())).toEqual({
      message: "Le paiement de cette commande est en cours de confirmation.",
    });
    expect(sessions.expire).not.toHaveBeenCalled();
    expect(annulerCommande).not.toHaveBeenCalled();
  });

  it("session Stripe expired -> annulation sans nouvel appel d'expiration", async () => {
    sessions.retrieve.mockResolvedValue({ id: "cs_test_1", status: "expired" });

    expect(await annulerCommandeAdminAction(null, formulaire())).toBeNull();
    expect(sessions.expire).not.toHaveBeenCalled();
    expect(annulerCommande).toHaveBeenCalledOnce();
  });

  it("erreur de Stripe à la lecture -> message d'erreur, la commande n'est pas annulée", async () => {
    sessions.retrieve.mockRejectedValue(new Error("réseau"));

    const etat = await annulerCommandeAdminAction(null, formulaire());
    expect(etat?.message).toContain("service de paiement est indisponible");
    expect(annulerCommande).not.toHaveBeenCalled();
  });

  it("erreur de Stripe à l'expiration -> message d'erreur, la commande n'est pas annulée", async () => {
    sessions.retrieve.mockResolvedValue({ id: "cs_test_1", status: "open" });
    sessions.expire.mockRejectedValue(new Error("session déjà terminée"));

    const etat = await annulerCommandeAdminAction(null, formulaire());
    expect(etat?.message).toContain("service de paiement est indisponible");
    expect(annulerCommande).not.toHaveBeenCalled();
  });

  it("commande sans session Stripe -> annulée sans appeler Stripe", async () => {
    db.order.findUnique.mockResolvedValue({ status: "PENDING", stripeSessionId: null });

    expect(await annulerCommandeAdminAction(null, formulaire())).toBeNull();
    expect(sessions.retrieve).not.toHaveBeenCalled();
    expect(annulerCommande).toHaveBeenCalledWith("commande_1");
  });

  it("commande PAID -> refus, Stripe et annulation ne sont pas appelés", async () => {
    db.order.findUnique.mockResolvedValue({ status: "PAID", stripeSessionId: "cs_test_1" });

    expect(await annulerCommandeAdminAction(null, formulaire())).toEqual({
      message: "Cette commande ne peut plus être annulée.",
    });
    expect(sessions.retrieve).not.toHaveBeenCalled();
    expect(annulerCommande).not.toHaveBeenCalled();
  });

  it("commande introuvable -> message, rien n'est appelé", async () => {
    db.order.findUnique.mockResolvedValue(null);

    expect(await annulerCommandeAdminAction(null, formulaire())).toEqual({ message: "Commande introuvable." });
    expect(annulerCommande).not.toHaveBeenCalled();
  });

    it("webhook a déjà annulé la commande -> succès même si annulerCommande retourne false", async () => {
    sessions.retrieve.mockResolvedValue({ id: "cs_test_1", status: "open" });
    annulerCommande.mockResolvedValue(false);

    db.order.findUnique
      .mockResolvedValueOnce({ status: "PENDING", stripeSessionId: "cs_test_1" })
      .mockResolvedValueOnce({ status: "CANCELED" });

    expect(await annulerCommandeAdminAction(null, formulaire())).toBeNull();

    expect(db.order.findUnique).toHaveBeenCalledTimes(2);
  });

    it("commande PAID après annulation concurrente -> message de refus", async () => {
    sessions.retrieve.mockResolvedValue({ id: "cs_test_1", status: "open" });
    annulerCommande.mockResolvedValue(false);

    db.order.findUnique
      .mockResolvedValueOnce({ status: "PENDING", stripeSessionId: "cs_test_1" })
      .mockResolvedValueOnce({ status: "PAID" });

    expect(await annulerCommandeAdminAction(null, formulaire())).toEqual({
      message: "Cette commande ne peut plus être annulée.",
    });

    expect(db.order.findUnique).toHaveBeenCalledTimes(2);
  });
});

describe("ajouterProduitAction", () => {
  const champs = {
    name: "Gants nitrile",
    description: "Boîte de 100 gants médicaux en nitrile.",
    category: "PROTECTION",
    prix: "12,99",
    saleFormat: "Boîte de 100 gants",
    stock: "50",
    imageUrl: "",
  };

  function formulaireProduit(valeurs: Record<string, string> = champs) {
    const formData = new FormData();
    for (const [cle, valeur] of Object.entries(valeurs)) formData.set(cle, valeur);
    return formData;
  }

  beforeEach(() => {
    redirect.mockImplementation((url: string) => {
      throw new Error(`NEXT_REDIRECT ${url}`);
    });
  });

  it("valide -> produit créé en cents, accueil rafraîchi, redirection vers la fiche", async () => {
    creerProduit.mockResolvedValue("nouveau_1");

    await expect(ajouterProduitAction(null, formulaireProduit())).rejects.toThrow("NEXT_REDIRECT /produits/nouveau_1");

    expect(exigerAdmin).toHaveBeenCalledOnce();
    expect(creerProduit).toHaveBeenCalledWith({
      name: "Gants nitrile",
      description: "Boîte de 100 gants médicaux en nitrile.",
      category: "PROTECTION",
      priceCents: 1299,
      saleFormat: "Boîte de 100 gants",
      stock: 50,
      imageUrl: null,
    });
    expect(revalidatePath).toHaveBeenCalledWith("/");
  });

  it("champs invalides -> un message par champ, valeurs saisies renvoyées, rien n'est créé", async () => {
    const etat = await ajouterProduitAction(null, formulaireProduit({ ...champs, prix: "douze", stock: "-1" }));

    expect(etat?.erreurs).toHaveProperty("prix");
    expect(etat?.erreurs).toHaveProperty("stock");
    expect(etat?.erreurs).not.toHaveProperty("name");
    expect(etat?.valeurs).toMatchObject({ prix: "douze", stock: "-1", name: "Gants nitrile" });
    expect(creerProduit).not.toHaveBeenCalled();
  });

  it("champ inattendu (isActive) -> refusé avec un message général", async () => {
    const etat = await ajouterProduitAction(null, formulaireProduit({ ...champs, isActive: "false" }));
    expect(etat?.message).toBe("Champ inattendu dans le formulaire.");
    expect(creerProduit).not.toHaveBeenCalled();
  });

  it("erreur de la base -> message générique, pas de redirection", async () => {
    creerProduit.mockRejectedValue(new Error("base indisponible"));

    const etat = await ajouterProduitAction(null, formulaireProduit());

    expect(etat?.message).toBe("Une erreur est survenue. Veuillez réessayer.");
    expect(redirect).not.toHaveBeenCalled();
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("non admin -> exigerAdmin interrompt avant toute validation ou écriture", async () => {
    vi.mocked(exigerAdmin).mockRejectedValue(new Error("NEXT_NOT_FOUND"));
    await expect(ajouterProduitAction(null, formulaireProduit())).rejects.toThrow("NEXT_NOT_FOUND");
    expect(creerProduit).not.toHaveBeenCalled();
  });
});
