import { beforeEach, describe, expect, it, vi } from "vitest";

// Imitation : Prisma est remplacé, aucune base n'est utilisée.
const db = vi.hoisted(() => ({
  order: { findMany: vi.fn(), findUnique: vi.fn() },
}));

vi.mock("@/lib/prisma", () => ({ prisma: db }));
const { annulerCommandesExpirees } = vi.hoisted(() => ({ annulerCommandesExpirees: vi.fn() }));
vi.mock("./commande", () => ({ annulerCommandesExpirees }));

import { listerToutesCommandes, lireCommandeAdmin } from "./admin-commandes";

beforeEach(() => vi.resetAllMocks());

describe("listerToutesCommandes", () => {
  it("annule d'abord les commandes expirées sans session Stripe, puis lit les commandes", async () => {
    db.order.findMany.mockResolvedValue([]);
    await listerToutesCommandes();
    expect(annulerCommandesExpirees).toHaveBeenCalledOnce();
    expect(annulerCommandesExpirees.mock.invocationCallOrder[0]).toBeLessThan(db.order.findMany.mock.invocationCallOrder[0]);
  });

  it("sans statut : aucun filtre, donc ni userId ni statut dans where", async () => {
    db.order.findMany.mockResolvedValue([]);
    await listerToutesCommandes();
    const { where } = db.order.findMany.mock.calls[0][0];
    expect(where).toEqual({});
    expect(where).not.toHaveProperty("userId");
  });

  it("avec un statut : filtre par statut seulement", async () => {
    db.order.findMany.mockResolvedValue([]);
    await listerToutesCommandes("PAID");
    expect(db.order.findMany.mock.calls[0][0].where).toEqual({ status: "PAID" });
  });

  it("trie de la plus récente à la plus ancienne", async () => {
    db.order.findMany.mockResolvedValue([]);
    await listerToutesCommandes();
    expect(db.order.findMany.mock.calls[0][0].orderBy).toEqual({ createdAt: "desc" });
  });

  it("sélectionne la commande, le client (nom, courriel) et le nombre de lignes", async () => {
    db.order.findMany.mockResolvedValue([]);
    await listerToutesCommandes();
    expect(db.order.findMany.mock.calls[0][0].select).toEqual({
      id: true,
      createdAt: true,
      totalCents: true,
      status: true,
      user: { select: { name: true, email: true } },
      _count: { select: { items: true } },
    });
  });

  it("retourne les commandes telles que la base les donne", async () => {
    const commandes = [{ id: "c1" }, { id: "c2" }];
    db.order.findMany.mockResolvedValue(commandes);
    await expect(listerToutesCommandes()).resolves.toEqual(commandes);
  });
});

describe("lireCommandeAdmin", () => {
  it("cherche par identifiant seulement (pas de userId), paiements triés par date", async () => {
    db.order.findUnique.mockResolvedValue({ id: "c1" });
    await lireCommandeAdmin("c1");
    const arg = db.order.findUnique.mock.calls[0][0];
    expect(arg.where).toEqual({ id: "c1" });
    expect(arg.select.payments.orderBy).toEqual({ createdAt: "asc" });
  });

  it("inclut les lignes, le client et les montants enregistrés", async () => {
    db.order.findUnique.mockResolvedValue(null);
    await lireCommandeAdmin("c1");
    const { select } = db.order.findUnique.mock.calls[0][0];
    expect(select.items).toBeDefined();
    expect(select.user).toEqual({ select: { name: true, email: true } });
    expect(select).toMatchObject({ subtotalCents: true, tpsCents: true, tvqCents: true, totalCents: true, reservedUntil: true });
  });

  it("commande introuvable -> null", async () => {
    db.order.findUnique.mockResolvedValue(null);
    await expect(lireCommandeAdmin("inconnue")).resolves.toBeNull();
  });
});
