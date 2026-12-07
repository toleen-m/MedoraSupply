import { beforeEach, describe, expect, it, vi } from "vitest";

// Imitation : Prisma est remplacé pour tester chaque règle sans base réelle (même principe que lib/acces.test.ts).
const db = vi.hoisted(() => ({
  product: { findUnique: vi.fn() },
  panier: { upsert: vi.fn(), findUnique: vi.fn() },
  panierItem: {
    findUnique: vi.fn(),
    findFirst: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    updateMany: vi.fn(),
    deleteMany: vi.fn(),
  },
}));

vi.mock("@/lib/prisma", () => ({ prisma: db }));

import { ajouterAuPanier, lirePanier, modifierQuantite, retirerDuPanier } from "./panier";

function produit(stock: number, isActive = true) {
  db.product.findUnique.mockResolvedValue({ stock, isActive });
}

function dejaDansLePanier(quantite: number | null) {
  db.panierItem.findUnique.mockResolvedValue(quantite === null ? null : { id: "item_1", quantite });
}

beforeEach(() => {
  vi.resetAllMocks();
  db.panier.upsert.mockResolvedValue({ id: "panier_1" });
});

describe("ajouterAuPanier", () => {
  it("produit inactif -> refusé, rien n'est écrit (RM-22)", async () => {
    produit(50, false);
    const resultat = await ajouterAuPanier("u1", "p1", 1);
    expect(resultat).toEqual({ ok: false, message: "Ce produit n'est pas disponible." });
    expect(db.panierItem.create).not.toHaveBeenCalled();
  });

  it("produit inexistant -> refusé", async () => {
    db.product.findUnique.mockResolvedValue(null);
    expect((await ajouterAuPanier("u1", "inconnu", 1)).ok).toBe(false);
  });

  it("quantité supérieure au stock -> refusée avec le stock restant (RM-02)", async () => {
    produit(3);
    dejaDansLePanier(null);
    const resultat = await ajouterAuPanier("u1", "p1", 5);
    expect(resultat.ok).toBe(false);
    expect(resultat.message).toContain("il reste 3 unités");
    expect(db.panierItem.create).not.toHaveBeenCalled();
  });

  it("quantité déjà au panier + ajout > stock -> refusée (quantité combinée)", async () => {
    produit(10);
    dejaDansLePanier(8);
    const resultat = await ajouterAuPanier("u1", "p1", 3);
    expect(resultat.ok).toBe(false);
    expect(resultat.message).toContain("Vous en avez déjà 8");
    expect(db.panierItem.updateMany).not.toHaveBeenCalled();
  });

  it("quantité combinée > 99 -> refusée même si le stock suffit (RM-26)", async () => {
    produit(500);
    dejaDansLePanier(95);
    const resultat = await ajouterAuPanier("u1", "p1", 5);
    expect(resultat.ok).toBe(false);
    expect(resultat.message).toContain("99");
  });

  it("produit déjà au panier, quantité combinée valide -> quantités additionnées", async () => {
    produit(10);
    dejaDansLePanier(4);
    db.panierItem.updateMany.mockResolvedValue({ count: 1 });
    expect((await ajouterAuPanier("u1", "p1", 3)).ok).toBe(true);
    expect(db.panierItem.updateMany).toHaveBeenCalledWith({
      where: { id: "item_1", quantite: 4 },
      data: { quantite: 7 },
    });
  });

  it("nouveau produit -> ligne créée dans le panier de CET utilisateur", async () => {
    produit(10);
    dejaDansLePanier(null);
    expect((await ajouterAuPanier("u1", "p1", 2)).ok).toBe(true);
    expect(db.panier.upsert).toHaveBeenCalledWith(expect.objectContaining({ where: { userId: "u1" } }));
    expect(db.panierItem.create).toHaveBeenCalledWith({ data: { panierId: "panier_1", productId: "p1", quantite: 2 } });
  });

  it.each([0, 100, 2.5])("quantité %s (appel direct sans Zod) -> refusée sans lire la base", async (quantite) => {
    expect((await ajouterAuPanier("u1", "p1", quantite)).ok).toBe(false);
    expect(db.product.findUnique).not.toHaveBeenCalled();
  });
});

describe("modifierQuantite", () => {
  it("cherche la ligne seulement dans le panier de l'utilisateur (RM-14)", async () => {
    db.panierItem.findFirst.mockResolvedValue(null);
    const resultat = await modifierQuantite("u1", "p1", 2);
    expect(resultat).toEqual({ ok: false, message: "Ce produit n'est pas dans votre panier." });
    expect(db.panierItem.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({ where: { productId: "p1", panier: { userId: "u1" } } }),
    );
  });

  it("quantité supérieure au stock -> refusée", async () => {
    db.panierItem.findFirst.mockResolvedValue({ id: "item_1", product: { stock: 2, isActive: true } });
    expect((await modifierQuantite("u1", "p1", 5)).ok).toBe(false);
    expect(db.panierItem.update).not.toHaveBeenCalled();
  });

  it("produit devenu inactif -> refusé", async () => {
    db.panierItem.findFirst.mockResolvedValue({ id: "item_1", product: { stock: 50, isActive: false } });
    expect((await modifierQuantite("u1", "p1", 1)).ok).toBe(false);
  });

  it("quantité valide -> mise à jour", async () => {
    db.panierItem.findFirst.mockResolvedValue({ id: "item_1", product: { stock: 50, isActive: true } });
    expect((await modifierQuantite("u1", "p1", 7)).ok).toBe(true);
    expect(db.panierItem.update).toHaveBeenCalledWith({ where: { id: "item_1" }, data: { quantite: 7 } });
  });
});

describe("retirerDuPanier", () => {
  it("supprime seulement dans le panier de l'utilisateur ; rien trouvé -> message", async () => {
    db.panierItem.deleteMany.mockResolvedValue({ count: 0 });
    expect((await retirerDuPanier("u1", "p1")).ok).toBe(false);
    expect(db.panierItem.deleteMany).toHaveBeenCalledWith({ where: { productId: "p1", panier: { userId: "u1" } } });
  });
});

describe("lirePanier", () => {
  const ligne = (priceCents: number, quantite: number, extra: Partial<{ stock: number; isActive: boolean }> = {}) => ({
    quantite,
    product: { id: `p${priceCents}`, name: "Gants", saleFormat: "Boîte de 100", priceCents, stock: 100, isActive: true, ...extra },
  });

  it("pas de panier -> vide, sans totaux", async () => {
    db.panier.findUnique.mockResolvedValue(null);
    expect(await lirePanier("u1")).toEqual({ lignes: [], totaux: null, peutCommander: false, erreur: null });
  });

  it("1 × 12,99 $ -> TPS 0,65 $, TVQ 1,30 $, total 14,94 $ (US-07, critère 2)", async () => {
    db.panier.findUnique.mockResolvedValue({ items: [ligne(1299, 1)] });
    const { totaux, peutCommander } = await lirePanier("u1");
    expect(totaux).toEqual({ base: 1299, tps: 65, tvq: 130, total: 1494 });
    expect(peutCommander).toBe(true);
  });

  it("montant de ligne = prix × quantité ; sous-total = somme des lignes (exemple 3 : 59,90 $)", async () => {
    db.panier.findUnique.mockResolvedValue({ items: [ligne(1198, 4), ligne(599, 2)] });
    const { lignes, totaux } = await lirePanier("u1");
    expect(lignes.map((l) => l.montantCents)).toEqual([4792, 1198]);
    expect(totaux).toEqual({ base: 5990, tps: 300, tvq: 598, total: 6888 });
  });

  it("produit inactif ou stock insuffisant -> avertissement et commande bloquée", async () => {
    db.panier.findUnique.mockResolvedValue({
      items: [ligne(1299, 1, { isActive: false }), ligne(999, 5, { stock: 2 })],
    });
    const { lignes, peutCommander } = await lirePanier("u1");
    expect(lignes[0].avertissement).toContain("n'est plus disponible");
    expect(lignes[1].avertissement).toContain("il reste 2 unités");
    expect(peutCommander).toBe(false);
  });

  it("sous-total au-delà de 1 000 000 $ -> message au lieu d'une erreur (RM-25)", async () => {
    db.panier.findUnique.mockResolvedValue({ items: [ligne(2_000_000, 99)] });
    const resultat = await lirePanier("u1");
    expect(resultat.totaux).toBeNull();
    expect(resultat.erreur).toContain("1 000 000 $");
  });
});
