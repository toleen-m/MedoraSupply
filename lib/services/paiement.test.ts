import { beforeEach, describe, expect, it, vi } from "vitest";

// Imitations : Prisma, Stripe et les variables d'environnement sont remplacés (aucun appel réseau).
const db = vi.hoisted(() => ({
  $transaction: vi.fn(),
  order: { findFirst: vi.fn(), updateMany: vi.fn() },
  payment: { create: vi.fn() },
}));
const sessions = vi.hoisted(() => ({ create: vi.fn(), retrieve: vi.fn(), expire: vi.fn() }));

vi.mock("@/lib/prisma", () => ({ prisma: db }));
vi.mock("@/lib/stripe", () => ({ stripe: () => ({ checkout: { sessions } }) }));
vi.mock("@/lib/env", () => ({ envBase: () => ({ NEXT_PUBLIC_APP_URL: "http://localhost:3000/" }) }));

import { cleIdempotenceSession, construireLignesStripe, demarrerPaiement, DUREE_SESSION_STRIPE_MS } from "./paiement";

const maintenant = new Date("2026-12-09T15:00:00Z");

// 2 × 12,99 $ + 1 × 9,99 $ = 35,97 $ ; TPS 1,80 $ ; TVQ 3,59 $ ; total 41,36 $.
const commande = {
  id: "commande_1",
  status: "PENDING",
  tpsCents: 180,
  tvqCents: 359,
  totalCents: 4136,
  reservedUntil: new Date(maintenant.getTime() + 20 * 60 * 1000),
  stripeSessionId: null as string | null,
  items: [
    { productName: "Gants médicaux", saleFormat: "Boîte de 100 gants", unitPriceCents: 1299, quantite: 2 },
    { productName: "Masques médicaux", saleFormat: "Boîte de 50 masques", unitPriceCents: 999, quantite: 1 },
  ],
};

beforeEach(() => {
  vi.resetAllMocks();
  db.$transaction.mockImplementation(async (fn: (tx: typeof db) => unknown) => fn(db));
  db.order.findFirst.mockResolvedValue(commande);
  db.order.updateMany.mockResolvedValue({ count: 1 });
  sessions.create.mockResolvedValue({ id: "cs_test_nouvelle", url: "https://checkout.stripe.com/c/pay/cs_test_nouvelle" });
  sessions.expire.mockResolvedValue({});
});

describe("construireLignesStripe", () => {
  it("envoie les produits copiés dans la commande, puis la TPS et la TVQ (RM-06, RM-07)", () => {
    const lignes = construireLignesStripe(commande);
    expect(lignes.map((l) => [l.price_data?.product_data?.name, l.price_data?.unit_amount, l.quantity])).toEqual([
      ["Gants médicaux", 1299, 2],
      ["Masques médicaux", 999, 1],
      ["TPS (5 %)", 180, 1],
      ["TVQ (9,975 %)", 359, 1],
    ]);
    expect(lignes.every((l) => l.price_data?.currency === "cad")).toBe(true);
  });

  it("le total demandé à Stripe est exactement Order.totalCents", () => {
    const total = construireLignesStripe(commande).reduce(
      (somme, l) => somme + (l.price_data?.unit_amount ?? 0) * (l.quantity ?? 0),
      0,
    );
    expect(total).toBe(4136);
  });

  it("montants incohérents -> refusé (UC-09 7a)", () => {
    expect(() => construireLignesStripe({ ...commande, totalCents: 4137 })).toThrow("Montant incohérent");
  });
});

describe("demarrerPaiement", () => {
  it("cherche la commande avec le userId (RM-14) ; introuvable -> refusé", async () => {
    db.order.findFirst.mockResolvedValue(null);
    expect(await demarrerPaiement("u2", "commande_1", maintenant)).toEqual({ ok: false, message: "Commande introuvable." });
    expect(db.order.findFirst.mock.calls[0][0].where).toEqual({ id: "commande_1", userId: "u2" });
    expect(sessions.create).not.toHaveBeenCalled();
  });

  it.each(["PAID", "CANCELED", "REFUNDED"])("commande %s -> refusé, aucune session", async (status) => {
    db.order.findFirst.mockResolvedValue({ ...commande, status });
    const resultat = await demarrerPaiement("u1", "commande_1", maintenant);
    expect(resultat).toEqual({ ok: false, message: "Cette commande ne peut plus être payée." });
    expect(sessions.create).not.toHaveBeenCalled();
  });

  it("réservation expirée (ou absente) -> refusé (RM-21)", async () => {
    for (const reservedUntil of [maintenant, null]) {
      db.order.findFirst.mockResolvedValue({ ...commande, reservedUntil });
      const resultat = await demarrerPaiement("u1", "commande_1", maintenant);
      expect(resultat.ok).toBe(false);
    }
    expect(sessions.create).not.toHaveBeenCalled();
  });

  it("crée une session Stripe avec les bons paramètres", async () => {
    const resultat = await demarrerPaiement("u1", "commande_1", maintenant);
    expect(resultat).toEqual({ ok: true, url: "https://checkout.stripe.com/c/pay/cs_test_nouvelle" });

    const parametres = sessions.create.mock.calls[0][0];
    expect(parametres).toMatchObject({
      mode: "payment",
      client_reference_id: "commande_1",
      metadata: { orderId: "commande_1" },
      payment_intent_data: { metadata: { orderId: "commande_1" } },
      // Barre oblique finale de NEXT_PUBLIC_APP_URL retirée.
      success_url: "http://localhost:3000/commandes/commande_1?session_id={CHECKOUT_SESSION_ID}",
      cancel_url: "http://localhost:3000/commandes/commande_1?paiement=annule",
      expires_at: Math.floor((maintenant.getTime() + DUREE_SESSION_STRIPE_MS) / 1000),
    });
    expect(parametres.line_items).toHaveLength(4);
  });

  it("clé d'idempotence liée à la commande et à expires_at, jamais aléatoire (B1)", async () => {
    await demarrerPaiement("u1", "commande_1", maintenant);
    const expiresAt = Math.floor((maintenant.getTime() + DUREE_SESSION_STRIPE_MS) / 1000);

    expect(sessions.create.mock.calls[0][1]).toEqual({ idempotencyKey: `checkout_commande_1_${expiresAt}` });
    // Même commande, même instant -> même clé (une requête renvoyée ne crée pas une 2e session).
    expect(cleIdempotenceSession("commande_1", expiresAt)).toBe(cleIdempotenceSession("commande_1", expiresAt));
    expect(cleIdempotenceSession("commande_2", expiresAt)).not.toBe(cleIdempotenceSession("commande_1", expiresAt));
  });

  it("double clic dans la même seconde : même session déjà enregistrée par l'autre requête -> rendue, pas fermée", async () => {
    db.order.updateMany.mockResolvedValue({ count: 0 });
    db.order.findFirst
      .mockResolvedValueOnce(commande) // lecture du début
      .mockResolvedValueOnce({ status: "PENDING", stripeSessionId: "cs_test_nouvelle" }); // relecture

    const resultat = await demarrerPaiement("u1", "commande_1", maintenant);
    expect(resultat).toEqual({ ok: true, url: "https://checkout.stripe.com/c/pay/cs_test_nouvelle" });
    expect(sessions.expire).not.toHaveBeenCalled();
    expect(db.payment.create).not.toHaveBeenCalled(); // un seul Payment : celui de l'autre requête
  });

  it("la session dure 31 minutes (minimum Stripe 30 min + marge)", () => {
    expect(DUREE_SESSION_STRIPE_MS).toBe(31 * 60 * 1000);
  });

  it("enregistre la session dans la commande, prolonge la réservation et crée un Payment PENDING", async () => {
    await demarrerPaiement("u1", "commande_1", maintenant);
    const finSession = new Date(maintenant.getTime() + DUREE_SESSION_STRIPE_MS);

    expect(db.order.updateMany).toHaveBeenCalledWith({
      where: { id: "commande_1", userId: "u1", status: "PENDING", stripeSessionId: null },
      data: { stripeSessionId: "cs_test_nouvelle", reservedUntil: finSession },
    });
    expect(db.payment.create).toHaveBeenCalledWith({
      data: { orderId: "commande_1", status: "PENDING", amountCents: 4136, stripeSessionId: "cs_test_nouvelle" },
    });
  });

  it("session encore ouverte -> réutilisée, aucune nouvelle session (ENF-09, US-10)", async () => {
    db.order.findFirst.mockResolvedValue({ ...commande, stripeSessionId: "cs_test_ancienne" });
    sessions.retrieve.mockResolvedValue({ status: "open", url: "https://checkout.stripe.com/c/pay/cs_test_ancienne" });

    const resultat = await demarrerPaiement("u1", "commande_1", maintenant);
    expect(resultat).toEqual({ ok: true, url: "https://checkout.stripe.com/c/pay/cs_test_ancienne" });
    expect(sessions.retrieve).toHaveBeenCalledWith("cs_test_ancienne");
    expect(sessions.create).not.toHaveBeenCalled();
    expect(db.payment.create).not.toHaveBeenCalled();
  });

  it("session déjà payée (complete) -> pas de nouvelle session", async () => {
    db.order.findFirst.mockResolvedValue({ ...commande, stripeSessionId: "cs_test_ancienne" });
    sessions.retrieve.mockResolvedValue({ status: "complete", url: null });

    const resultat = await demarrerPaiement("u1", "commande_1", maintenant);
    expect(resultat).toEqual({ ok: false, message: "Le paiement de cette commande est en cours de vérification." });
    expect(sessions.create).not.toHaveBeenCalled();
  });

  it("session expirée -> nouvelle session, à condition que la commande ait encore l'ancienne", async () => {
    db.order.findFirst.mockResolvedValue({ ...commande, stripeSessionId: "cs_test_ancienne" });
    sessions.retrieve.mockResolvedValue({ status: "expired", url: null });

    const resultat = await demarrerPaiement("u1", "commande_1", maintenant);
    expect(resultat.ok).toBe(true);
    expect(db.order.updateMany.mock.calls[0][0].where.stripeSessionId).toBe("cs_test_ancienne");
  });

  it("commande modifiée entre-temps (annulée, 2e clic) -> nouvelle session expirée chez Stripe, rien d'enregistré", async () => {
    db.order.updateMany.mockResolvedValue({ count: 0 });

    const resultat = await demarrerPaiement("u1", "commande_1", maintenant);
    expect(resultat).toEqual({ ok: false, message: "Cette commande a été modifiée entre-temps. Veuillez réessayer." });
    expect(sessions.expire).toHaveBeenCalledWith("cs_test_nouvelle");
    expect(db.payment.create).not.toHaveBeenCalled();
  });

  it("erreur de Stripe -> lancée à l'appelant, rien d'enregistré", async () => {
    sessions.create.mockRejectedValue(new Error("Stripe indisponible"));
    await expect(demarrerPaiement("u1", "commande_1", maintenant)).rejects.toThrow("Stripe indisponible");
    expect(db.order.updateMany).not.toHaveBeenCalled();
  });
});
