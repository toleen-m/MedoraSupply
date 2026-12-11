import { beforeEach, describe, expect, it, vi } from "vitest";

// Imitation : Prisma est remplacé, aucune base n'est utilisée.
const db = vi.hoisted(() => ({
  orderItem: { groupBy: vi.fn() },
  product: { create: vi.fn() },
}));
vi.mock("@/lib/prisma", () => ({ prisma: db }));

import { chiffresProduits, creerProduit } from "./admin-produits";

beforeEach(() => vi.resetAllMocks());

describe("chiffresProduits", () => {
  const maintenant = new Date("2026-12-11T15:00:00Z");

  it("additionne les unités réservées (PENDING, réservation active) et vendues (PAID)", async () => {
    db.orderItem.groupBy
      .mockResolvedValueOnce([{ productId: "p1", _sum: { quantite: 3 } }])
      .mockResolvedValueOnce([
        { productId: "p1", _sum: { quantite: 10 } },
        { productId: "p2", _sum: { quantite: 4 } },
      ]);

    const chiffres = await chiffresProduits(["p1", "p2", "p3"], maintenant);

    expect(chiffres.get("p1")).toEqual({ reserve: 3, vendu: 10 });
    expect(chiffres.get("p2")).toEqual({ reserve: 0, vendu: 4 });
    expect(chiffres.get("p3")).toEqual({ reserve: 0, vendu: 0 }); // aucune commande
  });

  it("réservé : seulement PENDING dont reservedUntil est après maintenant (RM-21) ; vendu : PAID", async () => {
    db.orderItem.groupBy.mockResolvedValue([]);
    await chiffresProduits(["p1"], maintenant);

    expect(db.orderItem.groupBy.mock.calls[0][0].where).toEqual({
      productId: { in: ["p1"] },
      order: { status: "PENDING", reservedUntil: { gt: maintenant } },
    });
    expect(db.orderItem.groupBy.mock.calls[1][0].where).toEqual({
      productId: { in: ["p1"] },
      order: { status: "PAID" },
    });
  });

  it("aucun produit -> aucune requête", async () => {
    expect((await chiffresProduits([], maintenant)).size).toBe(0);
    expect(db.orderItem.groupBy).not.toHaveBeenCalled();
  });

  it("ligne sans produit (produit supprimé, productId null) -> ignorée", async () => {
    db.orderItem.groupBy.mockResolvedValueOnce([{ productId: null, _sum: { quantite: 7 } }]).mockResolvedValueOnce([]);
    const chiffres = await chiffresProduits(["p1"], maintenant);
    expect(chiffres.get("p1")).toEqual({ reserve: 0, vendu: 0 });
    expect(chiffres.size).toBe(1);
  });
});

describe("creerProduit", () => {
  it("crée un produit actif avec les champs donnés et retourne son id", async () => {
    db.product.create.mockResolvedValue({ id: "nouveau_1" });
    const donnees = {
      name: "Gants nitrile",
      description: "Boîte de 100 gants médicaux.",
      category: "PROTECTION" as const,
      priceCents: 1299,
      saleFormat: "Boîte de 100 gants",
      stock: 50,
      imageUrl: null,
    };

    expect(await creerProduit(donnees)).toBe("nouveau_1");
    expect(db.product.create).toHaveBeenCalledWith({ data: { ...donnees, isActive: true }, select: { id: true } });
  });
});
