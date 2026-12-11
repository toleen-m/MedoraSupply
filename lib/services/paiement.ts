// Service de paiement (US-08, US-10, UC-08 étapes 7-8, UC-09 étapes 1-4) : démarre ou reprend
// le paiement d'une commande PENDING avec Stripe Checkout.
// Ce service ne marque JAMAIS une commande comme payée : seul le webhook Stripe signé le fait (RM-11, tâche 9).
// Règles : RM-07 / RM-08 (montants relus dans la commande), RM-14 (commande filtrée par userId),
// RM-21 (réservation), RM-24 / ENF-01 (la carte est saisie chez Stripe, jamais chez nous), ENF-09 (pas de double paiement).

import type Stripe from "stripe";
import { envBase } from "@/lib/env";
import { prisma } from "@/lib/prisma";
import { stripe } from "@/lib/stripe";

/**
 * Durée d'une session Stripe Checkout. Stripe exige au moins 30 minutes après la création de la session :
 * 31 minutes laissent une marge pour le temps de chargement (décision de l'équipe).
 * La réservation du stock (Order.reservedUntil) est alignée sur la fin de la session (RM-21).
 */
export const DUREE_SESSION_STRIPE_MS = 31 * 60 * 1000;

export type CommandeAPayer = {
  tpsCents: number;
  tvqCents: number;
  totalCents: number;
  items: { productName: string; saleFormat: string; unitPriceCents: number; quantite: number }[];
};

export type ResultatPaiement = { ok: true; url: string } | { ok: false; message: string };

/**
 * Lignes envoyées à Stripe : les produits copiés dans la commande (RM-07), puis la TPS et la TVQ
 * en lignes séparées, avec les montants enregistrés (RM-06). Le total demandé par Stripe est ainsi
 * exactement Order.totalCents ; les taxes automatiques de Stripe arrondiraient autrement.
 * Calcul pur (sans base) : testé directement.
 */
export function construireLignesStripe(commande: CommandeAPayer): Stripe.Checkout.SessionCreateParams.LineItem[] {
  const ligne = (name: string, unitAmount: number, quantity: number, description?: string) => ({
    quantity,
    price_data: {
      currency: "cad",
      unit_amount: unitAmount, // en cents (RM-09)
      product_data: description ? { name, description } : { name },
    },
  });

  const lignes = commande.items.map((item) =>
    ligne(item.productName, item.unitPriceCents, item.quantite, item.saleFormat),
  );
  if (commande.tpsCents > 0) lignes.push(ligne("TPS (5 %)", commande.tpsCents, 1));
  if (commande.tvqCents > 0) lignes.push(ligne("TVQ (9,975 %)", commande.tvqCents, 1));

  // Garde-fou : Stripe ne doit jamais demander un autre montant que celui de la commande (UC-09 7a).
  const somme = lignes.reduce((total, l) => total + l.price_data.unit_amount * l.quantity, 0);
  if (somme !== commande.totalCents) {
    throw new Error(`Montant incohérent : lignes ${somme} cents, commande ${commande.totalCents} cents.`);
  }
  return lignes;
}

/** Clé d'idempotence de la création d'une session : la commande + la fin de la session (en secondes). */
export function cleIdempotenceSession(orderId: string, expiresAt: number): string {
  return `checkout_${orderId}_${expiresAt}`;
}

/**
 * Démarre (ou reprend) le paiement d'une commande de cet utilisateur et retourne l'adresse de la page Stripe.
 * - Une session encore ouverte est réutilisée : une seule session ouverte par commande (ENF-09).
 *   Après un refus de carte, la session reste ouverte et le client réessaie dedans (US-10).
 * - Sinon une nouvelle session est créée, un Payment PENDING est enregistré, et la réservation est
 *   prolongée jusqu'à la fin de la session.
 * Les erreurs de Stripe (réseau, clé) sont lancées : l'appelant les transforme en message.
 */
export async function demarrerPaiement(
  userId: string,
  orderId: string,
  maintenant: Date = new Date(),
): Promise<ResultatPaiement> {
  const commande = await prisma.order.findFirst({
    where: { id: orderId, userId }, // RM-14
    select: {
      id: true,
      status: true,
      tpsCents: true,
      tvqCents: true,
      totalCents: true,
      reservedUntil: true,
      stripeSessionId: true,
      items: {
        orderBy: { productName: "asc" },
        select: { productName: true, saleFormat: true, unitPriceCents: true, quantite: true },
      },
    },
  });
  if (!commande) return { ok: false, message: "Commande introuvable." };
  if (commande.status !== "PENDING") return { ok: false, message: "Cette commande ne peut plus être payée." };
  if (!commande.reservedUntil || commande.reservedUntil <= maintenant) {
    return {
      ok: false,
      message: "La réservation de cette commande a expiré. Remettez ses articles dans votre panier pour la repasser.",
    };
  }

  // 1. Session déjà créée pour cette commande : on la reprend si elle est encore ouverte.
  if (commande.stripeSessionId) {
    const existante = await stripe().checkout.sessions.retrieve(commande.stripeSessionId);
    if (existante.status === "open" && existante.url) return { ok: true, url: existante.url };
    if (existante.status === "complete") {
      return { ok: false, message: "Le paiement de cette commande est en cours de vérification." };
    }
    // Session expirée : on en crée une nouvelle ci-dessous.
  }

  // 2. Nouvelle session. Les montants viennent de la commande enregistrée, jamais du navigateur (RM-08).
  const finSession = new Date(maintenant.getTime() + DUREE_SESSION_STRIPE_MS);
  const expiresAt = Math.floor(finSession.getTime() / 1000); // en secondes pour Stripe
  const adresseSite = envBase().NEXT_PUBLIC_APP_URL.replace(/\/+$/, "");

  const session = await stripe().checkout.sessions.create(
    {
      mode: "payment",
      locale: "fr-CA",
      line_items: construireLignesStripe(commande),
      // Pour que le webhook retrouve la commande.
      client_reference_id: commande.id,
      metadata: { orderId: commande.id },
      payment_intent_data: { metadata: { orderId: commande.id } },
      // Pages de retour (B2) : Stripe remplace {CHECKOUT_SESSION_ID} par l'identifiant de la session.
      success_url: `${adresseSite}/paiement/succes?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${adresseSite}/paiement/annule?commande=${encodeURIComponent(commande.id)}`,
      expires_at: expiresAt,
    },
    // Clé d'idempotence liée à la commande (B1), jamais aléatoire. Stripe exige les MÊMES paramètres pour une
    // même clé : elle contient donc aussi expires_at, le seul paramètre qui change d'une tentative à l'autre.
    // Une requête renvoyée (coupure réseau, double clic dans la même seconde) donne la même session, pas une 2e.
    { idempotencyKey: cleIdempotenceSession(commande.id, expiresAt) },
  );

  // 3. Enregistrement, seulement si personne n'a changé la commande entre-temps : toujours PENDING
  //    (pas annulée par l'admin) et même session qu'au moment de la lecture (pas de 2e clic simultané).
  const enregistree = await prisma.$transaction(async (tx) => {
    const { count } = await tx.order.updateMany({
      where: { id: commande.id, userId, status: "PENDING", stripeSessionId: commande.stripeSessionId },
      data: { stripeSessionId: session.id, reservedUntil: finSession }, // RM-21 : réservation = durée de la session
    });
    if (count === 0) return false;

    await tx.payment.create({
      data: { orderId: commande.id, status: "PENDING", amountCents: commande.totalCents, stripeSessionId: session.id },
    });
    return true;
  });

  if (!enregistree && session.url) {
    // Double clic dans la même seconde : la même clé a rendu la même session, que l'autre requête vient
    // d'enregistrer. Ce n'est pas une session inutilisée : on la donne au client au lieu de la fermer.
    const actuelle = await prisma.order.findFirst({
      where: { id: commande.id, userId },
      select: { status: true, stripeSessionId: true },
    });
    if (actuelle?.status === "PENDING" && actuelle.stripeSessionId === session.id) return { ok: true, url: session.url };
  }

  if (!enregistree || !session.url) {
    // La session ne sera jamais utilisée : on la ferme chez Stripe pour qu'elle ne puisse pas être payée.
    await stripe()
      .checkout.sessions.expire(session.id)
      .catch((erreur) => console.error("Impossible d'expirer la session Stripe inutilisée :", erreur));
    return { ok: false, message: "Cette commande a été modifiée entre-temps. Veuillez réessayer." };
  }

  return { ok: true, url: session.url };
}
