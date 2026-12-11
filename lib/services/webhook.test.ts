import { beforeEach, describe, expect, it, vi } from "vitest";
import type Stripe from "stripe";
import { Prisma } from "@/app/generated/prisma/client";

// Imitation : Prisma est remplacé ; $transaction exécute simplement la fonction avec la même imitation.
const db = vi.hoisted(() => ({
  $transaction: vi.fn(),
  webhookEvent: { create: vi.fn() },
  order: { findUnique: vi.fn(), updateMany: vi.fn() },
  payment: { updateMany: vi.fn() },
  orderItem: { findMany: vi.fn() },
  product: { update: vi.fn() },
}));

vi.mock("@/lib/prisma", () => ({ prisma: db }));

import { traiterEvenementStripe } from "./webhook";

const commande = { id: "commande_1", status: "PENDING", totalCents: 4136, stripeSessionId: "cs_test_1" };

function evenement(type: string, objet: Record<string, unknown>, id = "evt_1") {
  return { id, type, data: { object: objet } } as unknown as Stripe.Event;
}

const sessionPayee = {
  id: "cs_test_1",
  payment_status: "paid",
  amount_total: 4136,
  currency: "cad",
  payment_intent: "pi_1",
  client_reference_id: "commande_1",
  metadata: { orderId: "commande_1" },
};
const intentReussi = { id: "pi_1", amount_received: 4136, currency: "cad", metadata: { orderId: "commande_1" } };

beforeEach(() => {
  vi.resetAllMocks();
  vi.spyOn(console, "error").mockImplementation(() => {});
  db.$transaction.mockImplementation(async (fn: (tx: typeof db) => unknown) => fn(db));
  db.webhookEvent.create.mockResolvedValue({});
  db.order.findUnique.mockResolvedValue(commande);
  db.order.updateMany.mockResolvedValue({ count: 1 });
  db.payment.updateMany.mockResolvedValue({ count: 1 });
  db.orderItem.findMany.mockResolvedValue([]);
});

describe("idempotence (RM-13)", () => {
  it("enregistre l'événement dans WebhookEvent", async () => {
    expect(await traiterEvenementStripe(evenement("checkout.session.completed", sessionPayee))).toBe("traite");
    expect(db.webhookEvent.create).toHaveBeenCalledWith({
      data: { stripeEventId: "evt_1", type: "checkout.session.completed" },
    });
  });

  it("événement déjà enregistré (P2002) -> « deja-traite », rien n'est refait (US-09 critère 3)", async () => {
    db.webhookEvent.create.mockRejectedValue(
      new Prisma.PrismaClientKnownRequestError("Unique constraint failed", { code: "P2002", clientVersion: "test" }),
    );
    expect(await traiterEvenementStripe(evenement("checkout.session.completed", sessionPayee))).toBe("deja-traite");
    expect(db.order.updateMany).not.toHaveBeenCalled();
    expect(db.payment.updateMany).not.toHaveBeenCalled();
  });

  it("autre erreur de la base -> lancée (la route répond 500, Stripe renverra)", async () => {
    db.webhookEvent.create.mockRejectedValue(new Error("base indisponible"));
    await expect(traiterEvenementStripe(evenement("checkout.session.completed", sessionPayee))).rejects.toThrow(
      "base indisponible",
    );
  });

  it("le traitement se fait dans la même transaction que l'enregistrement", async () => {
    await traiterEvenementStripe(evenement("checkout.session.completed", sessionPayee));
    expect(db.$transaction).toHaveBeenCalledOnce();
  });
});

describe("checkout.session.completed", () => {
  it("payé -> Payment SUCCEEDED et commande PENDING -> PAID (RM-11)", async () => {
    await traiterEvenementStripe(evenement("checkout.session.completed", sessionPayee));

    expect(db.payment.updateMany).toHaveBeenCalledWith({
      where: { orderId: "commande_1", stripeSessionId: "cs_test_1" },
      data: { status: "SUCCEEDED", stripePaymentIntentId: "pi_1" },
    });
    expect(db.order.updateMany).toHaveBeenCalledWith({
      where: { id: "commande_1", status: "PENDING" },
      data: { status: "PAID" },
    });
  });

  it("session terminée mais pas encore payée -> rien ne change", async () => {
    await traiterEvenementStripe(evenement("checkout.session.completed", { ...sessionPayee, payment_status: "unpaid" }));
    expect(db.order.updateMany).not.toHaveBeenCalled();
    expect(db.payment.updateMany).not.toHaveBeenCalled();
  });

  it("montant différent de la commande -> paiement NON confirmé (UC-09 7a)", async () => {
    await traiterEvenementStripe(evenement("checkout.session.completed", { ...sessionPayee, amount_total: 100 }));
    expect(db.order.updateMany).not.toHaveBeenCalled();
    expect(db.payment.updateMany).not.toHaveBeenCalled();
    expect(console.error).toHaveBeenCalled();
  });

  it("devise différente -> paiement NON confirmé", async () => {
    await traiterEvenementStripe(evenement("checkout.session.completed", { ...sessionPayee, currency: "usd" }));
    expect(db.order.updateMany).not.toHaveBeenCalled();
  });

  it("commande introuvable ou sans orderId -> ignoré, sans erreur", async () => {
    db.order.findUnique.mockResolvedValue(null);
    await expect(traiterEvenementStripe(evenement("checkout.session.completed", sessionPayee))).resolves.toBe("traite");

    await traiterEvenementStripe(
      evenement("checkout.session.completed", { ...sessionPayee, metadata: {}, client_reference_id: null }, "evt_2"),
    );
    expect(db.order.updateMany).not.toHaveBeenCalled();
  });

  it("commande déjà PAID -> le statut n'est pas modifié une 2e fois (ENF-09)", async () => {
    db.order.findUnique.mockResolvedValue({ ...commande, status: "PAID" });
    await traiterEvenementStripe(evenement("checkout.session.completed", sessionPayee));
    expect(db.order.updateMany).not.toHaveBeenCalled();
  });

  it("commande déjà CANCELED -> reste annulée, Payment SUCCEEDED gardé, erreur « à rembourser »", async () => {
    db.order.findUnique.mockResolvedValue({ ...commande, status: "CANCELED" });
    await traiterEvenementStripe(evenement("checkout.session.completed", sessionPayee));

    expect(db.order.updateMany).not.toHaveBeenCalled();
    expect(db.payment.updateMany.mock.calls[0][0].data.status).toBe("SUCCEEDED");
    expect(vi.mocked(console.error).mock.calls[0][0]).toContain("à rembourser");
  });
});

describe("payment_intent.succeeded", () => {
  it("retrouve la commande par metadata.orderId et confirme avec la session de la commande", async () => {
    await traiterEvenementStripe(evenement("payment_intent.succeeded", intentReussi));

    expect(db.order.findUnique.mock.calls[0][0].where).toEqual({ id: "commande_1" });
    expect(db.payment.updateMany).toHaveBeenCalledWith({
      where: { orderId: "commande_1", stripeSessionId: "cs_test_1" },
      data: { status: "SUCCEEDED", stripePaymentIntentId: "pi_1" },
    });
    expect(db.order.updateMany).toHaveBeenCalledWith({
      where: { id: "commande_1", status: "PENDING" },
      data: { status: "PAID" },
    });
  });

  it("montant reçu différent -> NON confirmé", async () => {
    await traiterEvenementStripe(evenement("payment_intent.succeeded", { ...intentReussi, amount_received: 4135 }));
    expect(db.order.updateMany).not.toHaveBeenCalled();
  });

  it("après checkout.session.completed : commande déjà PAID, pas de 2e confirmation", async () => {
    await traiterEvenementStripe(evenement("checkout.session.completed", sessionPayee, "evt_1"));
    db.order.findUnique.mockResolvedValue({ ...commande, status: "PAID" });
    await traiterEvenementStripe(evenement("payment_intent.succeeded", intentReussi, "evt_2"));

    expect(db.order.updateMany).toHaveBeenCalledOnce();
  });
});

describe("payment_intent.payment_failed", () => {
  it("Payment de la session en cours -> FAILED, la commande reste PENDING (RM-12)", async () => {
    await traiterEvenementStripe(
      evenement("payment_intent.payment_failed", { id: "pi_1", metadata: { orderId: "commande_1" } }),
    );

    expect(db.payment.updateMany).toHaveBeenCalledWith({
      where: { orderId: "commande_1", stripeSessionId: "cs_test_1", status: { not: "SUCCEEDED" } },
      data: { status: "FAILED", stripePaymentIntentId: "pi_1" },
    });
    expect(db.order.updateMany).not.toHaveBeenCalled();
  });

  it("sans orderId -> ignoré", async () => {
    await traiterEvenementStripe(evenement("payment_intent.payment_failed", { id: "pi_1", metadata: {} }));
    expect(db.payment.updateMany).not.toHaveBeenCalled();
  });
});

describe("autres événements", () => {
  it.each(["charge.refunded", "customer.created"])(
    "%s -> seulement enregistré dans WebhookEvent",
    async (type) => {
      expect(await traiterEvenementStripe(evenement(type, { id: "x" }))).toBe("traite");
      expect(db.webhookEvent.create).toHaveBeenCalledOnce();
      expect(db.order.updateMany).not.toHaveBeenCalled();
      expect(db.payment.updateMany).not.toHaveBeenCalled();
    },
  );
});

describe("checkout.session.expired (RM-21)", () => {
  const sessionExpiree = { id: "cs_test_1" };

  it("session en cours de la commande -> CANCELED, stock rendu, Payment PENDING -> FAILED", async () => {
    db.orderItem.findMany.mockResolvedValue([
      { productId: "p_gants", quantite: 3 },
      { productId: null, quantite: 1 }, // produit supprimé du catalogue
    ]);

    expect(await traiterEvenementStripe(evenement("checkout.session.expired", sessionExpiree))).toBe("traite");

    expect(db.order.findUnique).toHaveBeenCalledWith({
      where: { stripeSessionId: "cs_test_1" },
      select: { id: true, status: true },
    });
    expect(db.order.updateMany).toHaveBeenCalledWith({
      where: { id: "commande_1", status: "PENDING" },
      data: { status: "CANCELED" },
    });
    expect(db.product.update).toHaveBeenCalledOnce();
    expect(db.product.update).toHaveBeenCalledWith({ where: { id: "p_gants" }, data: { stock: { increment: 3 } } });
    expect(db.payment.updateMany).toHaveBeenCalledWith({
      where: { orderId: "commande_1", stripeSessionId: "cs_test_1", status: "PENDING" },
      data: { status: "FAILED" },
    });
  });

  it("ancienne session (aucune commande ne l'a comme session en cours) -> aucun changement", async () => {
    db.order.findUnique.mockResolvedValue(null);

    await traiterEvenementStripe(evenement("checkout.session.expired", { id: "cs_ancienne" }));

    expect(db.order.updateMany).not.toHaveBeenCalled();
    expect(db.product.update).not.toHaveBeenCalled();
    expect(db.payment.updateMany).not.toHaveBeenCalled();
  });

  it("commande PAID -> jamais annulée, stock et paiement intacts", async () => {
    db.order.findUnique.mockResolvedValue({ id: "commande_1", status: "PAID" });

    await traiterEvenementStripe(evenement("checkout.session.expired", sessionExpiree));

    expect(db.order.updateMany).not.toHaveBeenCalled();
    expect(db.product.update).not.toHaveBeenCalled();
    expect(db.payment.updateMany).not.toHaveBeenCalled();
  });

  it("commande déjà annulée (count 0) -> le stock n'est pas rendu une 2e fois", async () => {
    db.order.findUnique.mockResolvedValue({ id: "commande_1", status: "CANCELED" });
    db.order.updateMany.mockResolvedValue({ count: 0 });

    await traiterEvenementStripe(evenement("checkout.session.expired", sessionExpiree));

    expect(db.product.update).not.toHaveBeenCalled();
  });

  it("événement reçu deux fois (P2002) -> le stock n'est rendu qu'une seule fois (RM-13)", async () => {
    db.orderItem.findMany.mockResolvedValue([{ productId: "p_gants", quantite: 3 }]);
    db.webhookEvent.create
      .mockResolvedValueOnce({})
      .mockRejectedValueOnce(
        new Prisma.PrismaClientKnownRequestError("Unique constraint failed", { code: "P2002", clientVersion: "test" }),
      );
    const e = evenement("checkout.session.expired", sessionExpiree, "evt_expire");

    expect(await traiterEvenementStripe(e)).toBe("traite");
    expect(await traiterEvenementStripe(e)).toBe("deja-traite");

    expect(db.product.update).toHaveBeenCalledTimes(1);
    expect(db.order.updateMany).toHaveBeenCalledTimes(1);
  });

  it("annulation et enregistrement de l'événement dans la même transaction", async () => {
    await traiterEvenementStripe(evenement("checkout.session.expired", sessionExpiree));
    expect(db.$transaction).toHaveBeenCalledOnce();
  });
});
