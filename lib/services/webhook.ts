// Traitement des événements Stripe (US-08, US-09, UC-08 étapes 9-10, UC-09 étapes 5-9).
// C'est le SEUL endroit où une commande passe à PAID (RM-11) : l'événement arrive ici après la
// vérification de sa signature par la route app/api/webhooks/stripe.
// Règles : RM-11 (PAID par webhook signé), RM-12 (échec -> pas payée), RM-13 (un événement traité une seule fois),
// ENF-09 (pas de double confirmation), UC-09 7a (montant vérifié).

import type Stripe from "stripe";
import { Prisma } from "@/app/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { annulerCommandeTx } from "./commande";

type Transaction = Prisma.TransactionClient;

export type ResultatWebhook = "traite" | "deja-traite";

/** L'événement est déjà dans WebhookEvent : lancé dans la transaction pour tout annuler. */
class EvenementDejaTraite extends Error {}

/**
 * Enregistre l'événement dans WebhookEvent ET le traite, dans UNE SEULE transaction :
 * - déjà enregistré (stripeEventId unique) -> rien n'est refait (RM-13) ;
 * - le traitement échoue -> l'enregistrement est annulé aussi, et Stripe renverra l'événement.
 * Deux envois simultanés du même événement : le 2e attend le 1er sur l'index unique, puis est refusé.
 */
export async function traiterEvenementStripe(event: Stripe.Event): Promise<ResultatWebhook> {
  try {
    await prisma.$transaction(
      async (tx) => {
        try {
          await tx.webhookEvent.create({ data: { stripeEventId: event.id, type: event.type } });
        } catch (erreur) {
          if (erreur instanceof Prisma.PrismaClientKnownRequestError && erreur.code === "P2002") {
            throw new EvenementDejaTraite();
          }
          throw erreur;
        }
        await appliquerEvenement(tx, event);
      },
      { timeout: 10_000 },
    );
    return "traite";
  } catch (erreur) {
    if (erreur instanceof EvenementDejaTraite) return "deja-traite";
    throw erreur;
  }
}

async function appliquerEvenement(tx: Transaction, event: Stripe.Event) {
  switch (event.type) {
    case "checkout.session.completed": {
      const session = event.data.object;
      // « completed » veut dire que le client a terminé Checkout ; on confirme seulement si l'argent est reçu.
      if (session.payment_status !== "paid") return;
      await confirmerPaiement(tx, {
        orderId: session.metadata?.orderId ?? session.client_reference_id,
        sessionId: session.id,
        paymentIntentId: typeof session.payment_intent === "string" ? session.payment_intent : (session.payment_intent?.id ?? null),
        montantCents: session.amount_total,
        devise: session.currency,
      });
      return;
    }

    case "payment_intent.succeeded": {
      const intent = event.data.object;
      await confirmerPaiement(tx, {
        orderId: intent.metadata?.orderId,
        sessionId: null, // retrouvée par la commande
        paymentIntentId: intent.id,
        montantCents: intent.amount_received,
        devise: intent.currency,
      });
      return;
    }

    case "payment_intent.payment_failed": {
      await enregistrerEchec(tx, event.data.object);
      return;
    }

    case "checkout.session.expired": {
      await annulerSessionExpiree(tx, event.data.object.id);
      return;
    }

    default:
      // Événement enregistré dans WebhookEvent, sans autre action (charge.refunded : remboursements).
      return;
  }
}

type PaiementRecu = {
  orderId: string | null | undefined;
  sessionId: string | null;
  paymentIntentId: string | null;
  montantCents: number | null;
  devise: string | null;
};

/**
 * Paiement réussi : Payment -> SUCCEEDED, puis commande PENDING -> PAID une seule fois.
 * Les deux événements d'un même paiement (checkout.session.completed et payment_intent.succeeded)
 * passent ici : le 1er confirme, le 2e ne trouve plus de commande PENDING et ne change rien (ENF-09).
 */
async function confirmerPaiement(tx: Transaction, paiement: PaiementRecu) {
  if (!paiement.orderId) {
    console.error("Webhook Stripe : paiement sans orderId, ignoré.");
    return;
  }

  const commande = await tx.order.findUnique({
    where: { id: paiement.orderId },
    select: { id: true, status: true, totalCents: true, stripeSessionId: true },
  });
  if (!commande) {
    console.error(`Webhook Stripe : commande ${paiement.orderId} introuvable.`);
    return;
  }

  // UC-09 7a : le montant payé doit être exactement celui de la commande, en dollars canadiens.
  if (paiement.montantCents !== commande.totalCents || paiement.devise?.toLowerCase() !== "cad") {
    console.error(
      `Webhook Stripe : montant reçu (${paiement.montantCents} ${paiement.devise}) différent de la commande ` +
        `${commande.id} (${commande.totalCents} cad). Paiement NON confirmé.`,
    );
    return;
  }

  const sessionId = paiement.sessionId ?? commande.stripeSessionId;
  if (sessionId) {
    await tx.payment.updateMany({
      where: { orderId: commande.id, stripeSessionId: sessionId },
      data: {
        status: "SUCCEEDED",
        ...(paiement.paymentIntentId ? { stripePaymentIntentId: paiement.paymentIntentId } : {}),
      },
    });
  }

  if (commande.status === "PENDING") {
    // Condition sur le statut : si un autre traitement a déjà changé la commande, rien n'est modifié.
    await tx.order.updateMany({ where: { id: commande.id, status: "PENDING" }, data: { status: "PAID" } });
  } else if (commande.status === "CANCELED") {
    // Le stock a déjà été rendu : la commande reste annulée, le paiement est gardé pour le remboursement.
    console.error(`Webhook Stripe : commande ${commande.id} payée après son annulation, à rembourser.`);
  }
}

/**
 * Paiement refusé (RM-12) : le Payment de la session en cours passe à FAILED, la commande reste PENDING.
 * Le client peut réessayer dans la même session Stripe (US-10).
 */
async function enregistrerEchec(tx: Transaction, intent: Stripe.PaymentIntent) {
  const orderId = intent.metadata?.orderId;
  if (!orderId) {
    console.error("Webhook Stripe : échec de paiement sans orderId, ignoré.");
    return;
  }

  const commande = await tx.order.findUnique({ where: { id: orderId }, select: { stripeSessionId: true } });
  if (!commande?.stripeSessionId) return;

  // Jamais d'un SUCCEEDED vers FAILED : les événements peuvent arriver dans le désordre
  // (refus de carte, puis réussite avec une autre carte dans la même session).
  await tx.payment.updateMany({
    where: { orderId, stripeSessionId: commande.stripeSessionId, status: { not: "SUCCEEDED" } },
    data: { status: "FAILED", stripePaymentIntentId: intent.id },
  });
}

/**
 * Session Stripe expirée (RM-21) : la commande PENDING qui a CETTE session est annulée et son stock rendu une seule fois,
 * et le Payment de la session passe à FAILED. Une session qui n'est plus celle de la commande (ancienne session,
 * remplacée par une nouvelle) ne change rien, et une commande PAID n'est jamais annulée.
 */
async function annulerSessionExpiree(tx: Transaction, sessionId: string) {
  const commande = await tx.order.findUnique({ where: { stripeSessionId: sessionId }, select: { id: true, status: true } });
  if (!commande || commande.status === "PAID") return;

  await annulerCommandeTx(tx, commande.id);
  await tx.payment.updateMany({
    where: { orderId: commande.id, stripeSessionId: sessionId, status: "PENDING" },
    data: { status: "FAILED" },
  });
}
