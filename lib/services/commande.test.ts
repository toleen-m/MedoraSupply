import { beforeEach, describe, expect, it, vi } from "vitest";

// Imitation : Prisma est remplacé ; $transaction exécute simplement la fonction avec la même imitation.
const db = vi.hoisted(() => ({
  $transaction: vi.fn(),
  panier: { upsert: vi.fn() },
  panierItem: { findMany: vi.fn(), deleteMany: vi.fn(), upsert: vi.fn() },
  product: { updateMany: vi.fn(), update: vi.fn() },
  order: { create: vi.fn(), updateMany: vi.fn(), findMany: vi.fn(), findFirst: vi.fn() },
  orderItem: { findMany: vi.fn() },
}));

vi.mock("@/lib/prisma", () => ({ prisma: db }));

import {
  annulerCommande,
  annulerCommandesExpirees,
  annulerCommandeTx,
  compenserEchecPaiement,
  creerCommande,
  DUREE_RESERVATION_MS,
  listerCommandes,
  lireCommande,
  preparerCommande,
  remettreCommandeAuPanier,
  trouverCommandeParSession,
} from "./commande";

const gants = { id: "p_gants", name: "Gants médicaux", saleFormat: "Boîte de 100 gants", priceCents: 1299, isActive: true };
const masques = { id: "p_masques", name: "Masques médicaux", saleFormat: "Boîte de 50 masques", priceCents: 999, isActive: true };

function panier(...lignes: { quantite: number; product: typeof gants }[]) {
  db.panierItem.findMany.mockResolvedValue(lignes.map((ligne, i) => ({ id: `item_${i}`, ...ligne })));
}

beforeEach(() => {
  vi.resetAllMocks();
  db.$transaction.mockImplementation(async (fn: (tx: typeof db) => unknown) => fn(db));
  db.product.updateMany.mockResolvedValue({ count: 1 });
  db.order.create.mockResolvedValue({ id: "commande_1" });
});

describe("preparerCommande", () => {
  it("copie le nom, le format et le prix de chaque produit (RM-07)", () => {
    const { items } = preparerCommande([{ quantite: 3, product: gants }]);
    expect(items).toEqual([
      { productId: "p_gants", productName: "Gants médicaux", saleFormat: "Boîte de 100 gants", unitPriceCents: 1299, quantite: 3 },
    ]);
  });

  it("un produit à 12,99 $ -> TPS 0,65 $, TVQ 1,30 $, total 14,94 $ (US-07 critère 2)", () => {
    const commande = preparerCommande([{ quantite: 1, product: gants }]);
    expect(commande).toMatchObject({ subtotalCents: 1299, tpsCents: 65, tvqCents: 130, totalCents: 1494 });
  });

  it("additionne les lignes : 2 × 12,99 $ + 1 × 9,99 $ = 35,97 $ (RM-05)", () => {
    const commande = preparerCommande([
      { quantite: 2, product: gants },
      { quantite: 1, product: masques },
    ]);
    expect(commande.subtotalCents).toBe(3597);
  });

  it("sous-total au-delà de 1 000 000 $ -> refusé (RM-25)", () => {
    const cher = { ...gants, priceCents: 2_000_000 };
    expect(() => preparerCommande([{ quantite: 99, product: cher }])).toThrow("1 000 000 $");
  });
});

describe("creerCommande", () => {
  const maintenant = new Date("2026-12-08T15:00:00Z");

  it("panier vide -> refusé, rien n'est créé", async () => {
    panier();
    expect(await creerCommande("u1", maintenant)).toEqual({ ok: false, message: "Votre panier est vide." });
    expect(db.order.create).not.toHaveBeenCalled();
  });

  it("produit désactivé -> refusé avant toute réservation (RM-22)", async () => {
    panier({ quantite: 1, product: { ...gants, isActive: false } });
    const resultat = await creerCommande("u1", maintenant);
    expect(resultat.ok).toBe(false);
    expect(db.product.updateMany).not.toHaveBeenCalled();
  });

  it("réserve le stock avec la condition stock >= quantité (RM-21, ENF-13)", async () => {
    panier({ quantite: 3, product: gants });
    db.panierItem.deleteMany.mockResolvedValue({ count: 1 });
    await creerCommande("u1", maintenant);
    expect(db.product.updateMany).toHaveBeenCalledWith({
      where: { id: "p_gants", isActive: true, stock: { gte: 3 } },
      data: { stock: { decrement: 3 } },
    });
  });

  it("stock pris entre-temps (count 0) -> refusé et rien n'est créé (RM-02)", async () => {
    panier({ quantite: 3, product: gants });
    db.product.updateMany.mockResolvedValue({ count: 0 });
    const resultat = await creerCommande("u1", maintenant);
    expect(resultat).toEqual({ ok: false, message: "Stock insuffisant pour « Gants médicaux ». Veuillez modifier votre panier." });
    expect(db.order.create).not.toHaveBeenCalled();
  });

  it("crée la commande PENDING réservée 30 minutes, avec ses lignes copiées (RM-10, RM-21)", async () => {
    panier({ quantite: 1, product: gants });
    db.panierItem.deleteMany.mockResolvedValue({ count: 1 });

    expect(await creerCommande("u1", maintenant)).toEqual({ ok: true, orderId: "commande_1" });

    const { data } = db.order.create.mock.calls[0][0];
    expect(data).toMatchObject({ userId: "u1", status: "PENDING", subtotalCents: 1299, totalCents: 1494 });
    expect(data.reservedUntil).toEqual(new Date(maintenant.getTime() + DUREE_RESERVATION_MS));
    expect(data.reservedUntil.toISOString()).toBe("2026-12-08T15:30:00.000Z");
    expect(data.items.create).toHaveLength(1);
  });

  it("vide le panier : seulement les lignes commandées", async () => {
    panier({ quantite: 1, product: gants }, { quantite: 2, product: masques });
    db.panierItem.deleteMany.mockResolvedValue({ count: 2 });
    await creerCommande("u1", maintenant);
    expect(db.panierItem.deleteMany).toHaveBeenCalledWith({ where: { id: { in: ["item_0", "item_1"] } } });
  });

  it("double clic : les lignes ont déjà été supprimées par l'autre commande -> refusé (ENF-09)", async () => {
    panier({ quantite: 1, product: gants });
    db.panierItem.deleteMany.mockResolvedValue({ count: 0 });
    const resultat = await creerCommande("u1", maintenant);
    expect(resultat.ok).toBe(false);
  });

  it("le panier est lu pour cet utilisateur seulement (RM-14)", async () => {
    panier();
    await creerCommande("u1", maintenant);
    expect(db.panierItem.findMany).toHaveBeenCalledWith(expect.objectContaining({ where: { panier: { userId: "u1" } } }));
  });
});

describe("annulerCommande", () => {
  it("commande PENDING -> CANCELED et le stock est rendu (RM-21)", async () => {
    db.order.updateMany.mockResolvedValue({ count: 1 });
    db.orderItem.findMany.mockResolvedValue([
      { productId: "p_gants", quantite: 3 },
      { productId: null, quantite: 1 }, // produit supprimé du catalogue
    ]);

    expect(await annulerCommande("c1")).toBe(true);
    expect(db.order.updateMany).toHaveBeenCalledWith({
      where: { id: "c1", status: "PENDING" },
      data: { status: "CANCELED" },
    });
    expect(db.product.update).toHaveBeenCalledTimes(1);
    expect(db.product.update).toHaveBeenCalledWith({ where: { id: "p_gants" }, data: { stock: { increment: 3 } } });
  });

  it("déjà annulée ou payée (count 0) -> le stock n'est pas rendu une 2e fois", async () => {
    db.order.updateMany.mockResolvedValue({ count: 0 });
    expect(await annulerCommande("c1")).toBe(false);
    expect(db.product.update).not.toHaveBeenCalled();
  });
});

describe("annulerCommandeTx", () => {
  it("utilise la transaction reçue : annule et rend le stock sans ouvrir de nouvelle transaction", async () => {
    db.order.updateMany.mockResolvedValue({ count: 1 });
    db.orderItem.findMany.mockResolvedValue([{ productId: "p_gants", quantite: 2 }]);

    expect(await annulerCommandeTx(db as never, "c1")).toBe(true);
    expect(db.$transaction).not.toHaveBeenCalled();
    expect(db.product.update).toHaveBeenCalledWith({ where: { id: "p_gants" }, data: { stock: { increment: 2 } } });
  });
});

describe("compenserEchecPaiement (B1)", () => {
  it("défait la commande dans une transaction : CANCELED, stock rendu, panier remis", async () => {
    db.order.updateMany.mockResolvedValue({ count: 1 });
    db.orderItem.findMany
      .mockResolvedValueOnce([{ productId: "p_gants", quantite: 3 }, { productId: null, quantite: 1 }]) // stock
      .mockResolvedValueOnce([{ productId: "p_gants", quantite: 3 }]); // panier (produits actifs seulement)
    db.panier.upsert.mockResolvedValue({ id: "panier_1" });

    expect(await compenserEchecPaiement("u1", "c1")).toBe(true);

    expect(db.$transaction).toHaveBeenCalledTimes(1);
    // Conditions dans la requête : ce client, encore PENDING, sans session Stripe enregistrée.
    expect(db.order.updateMany).toHaveBeenCalledWith({
      where: { userId: "u1", stripeSessionId: null, id: "c1", status: "PENDING" },
      data: { status: "CANCELED" },
    });
    expect(db.product.update).toHaveBeenCalledWith({ where: { id: "p_gants" }, data: { stock: { increment: 3 } } });
    expect(db.panier.upsert).toHaveBeenCalledWith(expect.objectContaining({ where: { userId: "u1" }, create: { userId: "u1" } }));
    expect(db.panierItem.upsert).toHaveBeenCalledTimes(1);
    expect(db.panierItem.upsert).toHaveBeenCalledWith({
      where: { panierId_productId: { panierId: "panier_1", productId: "p_gants" } },
      create: { panierId: "panier_1", productId: "p_gants", quantite: 3 },
      update: {}, // produit remis par le client entre-temps : sa quantité est gardée
    });
  });

  it("commande déjà avec session, payée, annulée ou d'un autre client (count 0) -> rien n'est défait", async () => {
    db.order.updateMany.mockResolvedValue({ count: 0 });

    expect(await compenserEchecPaiement("u1", "c1")).toBe(false);
    expect(db.product.update).not.toHaveBeenCalled();
    expect(db.panier.upsert).not.toHaveBeenCalled();
    expect(db.panierItem.upsert).not.toHaveBeenCalled();
  });
});

describe("remettreCommandeAuPanier", () => {
  const maintenant = new Date("2026-12-11T15:00:00Z");
  const passee = new Date("2026-12-11T14:00:00Z");
  const future = new Date("2026-12-11T15:20:00Z");

  beforeEach(() => {
    db.panier.upsert.mockResolvedValue({ id: "panier_1" });
    db.orderItem.findMany.mockResolvedValue([
      { productId: "p_gants", quantite: 2 },
      { productId: "p_masques", quantite: 1 },
    ]);
  });

  it("commande annulée -> mêmes produits et quantités remis dans le panier, produits actifs seulement (RM-22)", async () => {
    db.order.findFirst.mockResolvedValue({ status: "CANCELED", reservedUntil: passee });

    expect(await remettreCommandeAuPanier("u1", "c1", maintenant)).toEqual({ ok: true });

    expect(db.$transaction).toHaveBeenCalledTimes(1);
    expect(db.order.findFirst).toHaveBeenCalledWith({
      where: { id: "c1", userId: "u1" }, // RM-14
      select: { status: true, reservedUntil: true },
    });
    expect(db.orderItem.findMany).toHaveBeenCalledWith({
      where: { orderId: "c1", product: { is: { isActive: true } } },
      select: { productId: true, quantite: true },
    });
    expect(db.panierItem.upsert).toHaveBeenCalledTimes(2);
    expect(db.panierItem.upsert).toHaveBeenCalledWith({
      where: { panierId_productId: { panierId: "panier_1", productId: "p_gants" } },
      create: { panierId: "panier_1", productId: "p_gants", quantite: 2 },
      update: {}, // déjà dans le panier : la quantité choisie par le client est gardée
    });
  });

  it("PENDING dont la réservation est finie -> remise acceptée", async () => {
    db.order.findFirst.mockResolvedValue({ status: "PENDING", reservedUntil: passee });
    expect(await remettreCommandeAuPanier("u1", "c1", maintenant)).toEqual({ ok: true });
  });

  it("PENDING encore réservée ou PAID -> refusé, panier inchangé", async () => {
    for (const commande of [
      { status: "PENDING", reservedUntil: future },
      { status: "PAID", reservedUntil: passee },
    ]) {
      db.order.findFirst.mockResolvedValue(commande);
      expect(await remettreCommandeAuPanier("u1", "c1", maintenant)).toEqual({
        ok: false,
        message: "Seule une commande annulée ou expirée peut être remise dans le panier.",
      });
    }
    expect(db.panierItem.upsert).not.toHaveBeenCalled();
  });

  it("commande d'un autre client ou introuvable -> refusé", async () => {
    db.order.findFirst.mockResolvedValue(null);
    expect(await remettreCommandeAuPanier("u2", "c1", maintenant)).toEqual({ ok: false, message: "Commande introuvable." });
    expect(db.panierItem.upsert).not.toHaveBeenCalled();
  });

  it("plus aucun produit actif -> message, panier inchangé", async () => {
    db.order.findFirst.mockResolvedValue({ status: "CANCELED", reservedUntil: passee });
    db.orderItem.findMany.mockResolvedValue([]);

    expect(await remettreCommandeAuPanier("u1", "c1", maintenant)).toEqual({
      ok: false,
      message: "Aucun produit de cette commande n'est encore disponible.",
    });
    expect(db.panier.upsert).not.toHaveBeenCalled();
  });
});

describe("annulerCommandesExpirees", () => {
  const maintenant = new Date("2026-12-09T15:00:00Z");

  it("cherche seulement les PENDING expirées sans session Stripe", async () => {
    db.order.findMany.mockResolvedValue([]);
    await annulerCommandesExpirees(maintenant);
    expect(db.order.findMany).toHaveBeenCalledWith({
      where: { status: "PENDING", reservedUntil: { lt: maintenant }, stripeSessionId: null },
      select: { id: true },
    });
  });

  it("annule chaque commande trouvée dans sa propre transaction et rend son stock", async () => {
    db.order.findMany.mockResolvedValue([{ id: "c1" }, { id: "c2" }]);
    db.order.updateMany.mockResolvedValue({ count: 1 });
    db.orderItem.findMany.mockResolvedValue([{ productId: "p_gants", quantite: 1 }]);

    await annulerCommandesExpirees(maintenant);

    expect(db.$transaction).toHaveBeenCalledTimes(2);
    expect(db.order.updateMany).toHaveBeenCalledWith({ where: { id: "c1", status: "PENDING" }, data: { status: "CANCELED" } });
    expect(db.order.updateMany).toHaveBeenCalledWith({ where: { id: "c2", status: "PENDING" }, data: { status: "CANCELED" } });
    expect(db.product.update).toHaveBeenCalledTimes(2);
  });

  it("aucune commande éligible -> aucune annulation", async () => {
    db.order.findMany.mockResolvedValue([]);
    await annulerCommandesExpirees(maintenant);
    expect(db.$transaction).not.toHaveBeenCalled();
    expect(db.order.updateMany).not.toHaveBeenCalled();
  });

  it("une erreur sur une commande n'empêche pas les suivantes", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    db.order.findMany.mockResolvedValue([{ id: "c1" }, { id: "c2" }]);
    db.order.updateMany.mockRejectedValueOnce(new Error("base")).mockResolvedValueOnce({ count: 1 });
    db.orderItem.findMany.mockResolvedValue([]);

    await expect(annulerCommandesExpirees(maintenant)).resolves.toBeUndefined();
    expect(db.order.updateMany).toHaveBeenCalledTimes(2);
  });
});

describe("lireCommande", () => {
  it("annule d'abord les commandes expirées, puis lit la commande filtrée par userId (RM-14)", async () => {
    db.order.findMany.mockResolvedValue([]);
    db.order.findFirst.mockResolvedValue(null);

    await lireCommande("user_1", "c1");

    expect(db.order.findMany.mock.invocationCallOrder[0]).toBeLessThan(db.order.findFirst.mock.invocationCallOrder[0]);
    expect(db.order.findFirst).toHaveBeenCalledWith(expect.objectContaining({ where: { id: "c1", userId: "user_1" } }));
  });
});

describe("trouverCommandeParSession (B2)", () => {
  it("cherche par la session actuelle OU une session d'une tentative précédente, pour ce client seulement (RM-14)", async () => {
    db.order.findFirst.mockResolvedValue({ id: "c1" });

    expect(await trouverCommandeParSession("user_1", "cs_test_1")).toBe("c1");
    expect(db.order.findFirst).toHaveBeenCalledWith({
      where: {
        userId: "user_1",
        OR: [{ stripeSessionId: "cs_test_1" }, { payments: { some: { stripeSessionId: "cs_test_1" } } }],
      },
      select: { id: true },
    });
  });

  it("session inconnue ou d'un autre client -> null", async () => {
    db.order.findFirst.mockResolvedValue(null);
    expect(await trouverCommandeParSession("user_1", "cs_test_autre")).toBeNull();
  });
});

describe("listerCommandes", () => {
  it("annule d'abord les commandes expirées, puis liste celles de l'utilisateur", async () => {
    db.order.findMany.mockResolvedValue([]);
    await listerCommandes("user_1");
    expect(db.order.findMany).toHaveBeenCalledTimes(2);
    expect(db.order.findMany.mock.calls[0][0].where).toMatchObject({ status: "PENDING", stripeSessionId: null });
    expect(db.order.findMany.mock.calls[1][0].where).toEqual({ userId: "user_1" });
  });

  it("filtre strictement par userId (RM-14) et trie de la plus récente à la plus ancienne", async () => {
    db.order.findMany.mockResolvedValue([]);
    await listerCommandes("user_1");
    expect(db.order.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { userId: "user_1" }, orderBy: { createdAt: "desc" } }),
    );
  });

  it("sélectionne seulement id, createdAt, totalCents, status, reservedUntil et le nombre de lignes", async () => {
    db.order.findMany.mockResolvedValue([]);
    await listerCommandes("user_1");
    expect(db.order.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        select: {
          id: true,
          createdAt: true,
          totalCents: true,
          status: true,
          reservedUntil: true,
          _count: { select: { items: true } },
        },
      }),
    );
  });

  it("retourne les commandes telles que la base les donne", async () => {
    const commandes = [{ id: "c2", createdAt: new Date(), totalCents: 1494, status: "PAID", _count: { items: 2 } }];
    db.order.findMany.mockResolvedValueOnce([]).mockResolvedValueOnce(commandes); // 1er appel : commandes expirées
    await expect(listerCommandes("user_1")).resolves.toEqual(commandes);
  });

  it("aucune commande -> liste vide", async () => {
    db.order.findMany.mockResolvedValue([]);
    await expect(listerCommandes("user_1")).resolves.toEqual([]);
  });
});
