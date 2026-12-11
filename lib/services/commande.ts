// Service des commandes (US-07, US-08, UC-08 étapes 5 et 6) : seule couche qui crée et annule les commandes.
// Règles : RM-02 (stock), RM-05 / RM-06 (montants), RM-07 (copie des produits), RM-08 (tout est relu dans la base),
// RM-10 (PENDING), RM-14 (commande filtrée par userId), RM-21 (réservation 30 min, stock rendu une seule fois),
// RM-22 (produit désactivé), RM-25 (plafond), ENF-09 (pas de double commande), ENF-13 (commandes simultanées).
// Les refus prévus sont retournés en message français ({ ok: false }) au lieu d'être lancés (pas d'erreur 500).

import type { Prisma } from "@/app/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { calculerTaxes, MONTANT_MAX_CENTS } from "@/lib/taxes";

/** Durée de la réservation du stock d'une commande PENDING (RM-21). */
export const DUREE_RESERVATION_MS = 30 * 60 * 1000;

const PANIER_MODIFIE = "Votre panier a été modifié entre-temps. Veuillez vérifier votre panier et réessayer.";

/** Refus prévu : lancé dans la transaction pour tout annuler, puis transformé en message. */
class ErreurCommande extends Error {}

export type LigneACommander = {
  quantite: number;
  product: { id: string; name: string; saleFormat: string; priceCents: number };
};

export type ResultatCommande = { ok: true; orderId: string } | { ok: false; message: string };

/**
 * Lignes de commande et montants, à partir des lignes du panier lues dans la base.
 * Le nom, le prix et le format sont copiés (RM-07) : la commande ne change plus si le catalogue change.
 * Calcul pur (sans base) : testé directement.
 */
export function preparerCommande(lignes: LigneACommander[]) {
  const items = lignes.map(({ quantite, product }) => ({
    productId: product.id,
    productName: product.name,
    saleFormat: product.saleFormat,
    unitPriceCents: product.priceCents,
    quantite,
  }));

  const sousTotalCents = items.reduce((somme, item) => somme + item.unitPriceCents * item.quantite, 0); // RM-05
  if (sousTotalCents > MONTANT_MAX_CENTS) {
    throw new ErreurCommande("Le sous-total dépasse 1 000 000 $. Veuillez réduire les quantités.");
  }
  const taxes = calculerTaxes(sousTotalCents); // RM-06

  return {
    items,
    subtotalCents: taxes.base,
    tpsCents: taxes.tps,
    tvqCents: taxes.tvq,
    totalCents: taxes.total,
  };
}

/**
 * Crée la commande PENDING à partir du panier de cet utilisateur, en une seule transaction :
 * réservation du stock, commande et lignes, panier vidé. Si une étape échoue, rien n'est enregistré.
 */
export async function creerCommande(userId: string, maintenant: Date = new Date()): Promise<ResultatCommande> {
  try {
    const orderId = await prisma.$transaction(
      async (tx) => {
        // 1. Le panier est relu ici, dans la transaction : on ne se fie à rien de ce que la page a affiché (RM-08).
        const lignes = await tx.panierItem.findMany({
          where: { panier: { userId } },
          // Toujours le même ordre de verrouillage des produits : deux commandes simultanées ne se bloquent pas
          // mutuellement (interblocage).
          orderBy: { productId: "asc" },
          select: {
            id: true,
            quantite: true,
            product: { select: { id: true, name: true, saleFormat: true, priceCents: true, isActive: true } },
          },
        });
        if (lignes.length === 0) throw new ErreurCommande("Votre panier est vide.");

        const inactif = lignes.find((ligne) => !ligne.product.isActive);
        if (inactif) {
          throw new ErreurCommande(
            `« ${inactif.product.name} » n'est plus disponible. Veuillez le retirer de votre panier.`,
          );
        }

        const commande = preparerCommande(lignes);

        // 2. Réservation du stock (RM-21) : la condition stock >= quantité est vérifiée par la base au moment
        //    de l'écriture. Si un autre client a pris le stock entre-temps, count vaut 0 et tout est annulé.
        for (const item of commande.items) {
          const { count } = await tx.product.updateMany({
            where: { id: item.productId, isActive: true, stock: { gte: item.quantite } },
            data: { stock: { decrement: item.quantite } },
          });
          if (count === 0) {
            throw new ErreurCommande(
              `Stock insuffisant pour « ${item.productName} ». Veuillez modifier votre panier.`,
            );
          }
        }

        // 3. Commande PENDING (RM-10), stock réservé pendant 30 minutes (RM-21).
        const order = await tx.order.create({
          data: {
            userId,
            status: "PENDING",
            subtotalCents: commande.subtotalCents,
            tpsCents: commande.tpsCents,
            tvqCents: commande.tvqCents,
            totalCents: commande.totalCents,
            reservedUntil: new Date(maintenant.getTime() + DUREE_RESERVATION_MS),
            items: { create: commande.items },
          },
          select: { id: true },
        });

        // 4. Panier vidé. Double clic : la 2e transaction attend la 1re, ne trouve plus les lignes à supprimer
        //    et est annulée en entier (ENF-09).
        const { count } = await tx.panierItem.deleteMany({
          where: { id: { in: lignes.map((ligne) => ligne.id) } },
        });
        if (count !== lignes.length) throw new ErreurCommande(PANIER_MODIFIE);

        return order.id;
      },
      { timeout: 10_000 },
    );

    return { ok: true, orderId };
  } catch (erreur) {
    if (erreur instanceof ErreurCommande) return { ok: false, message: erreur.message };
    throw erreur;
  }
}

/**
 * Annule une commande PENDING et rend son stock, une seule fois (RM-21), dans la transaction de l'appelant.
 * Retourne false si la commande n'était pas PENDING (déjà annulée, payée...) : rien n'est modifié.
 * Utilisée par le webhook d'expiration de session Stripe, qui l'appelle dans sa propre transaction.
 */
export async function annulerCommandeTx(
  tx: Prisma.TransactionClient,
  orderId: string,
  conditions: Prisma.OrderWhereInput = {}, // conditions de plus, vérifiées dans la même requête (ex. compensation)
): Promise<boolean> {
  // Le changement de statut n'a lieu que si la commande est encore PENDING : un 2e appel trouve CANCELED,
  // count vaut 0 et le stock n'est pas rendu deux fois. Une commande PAID garde son stock.
  const { count } = await tx.order.updateMany({
    where: { ...conditions, id: orderId, status: "PENDING" },
    data: { status: "CANCELED" },
  });
  if (count === 0) return false;

  const items = await tx.orderItem.findMany({
    where: { orderId },
    orderBy: { productId: "asc" },
    select: { productId: true, quantite: true },
  });
  for (const { productId, quantite } of items) {
    if (!productId) continue; // produit supprimé du catalogue : plus de stock à rendre
    await tx.product.update({ where: { id: productId }, data: { stock: { increment: quantite } } });
  }
  return true;
}

/** Annule une commande PENDING dans sa propre transaction (voir annulerCommandeTx) ; l'appelant vérifie les droits. */
export async function annulerCommande(orderId: string): Promise<boolean> {
  return prisma.$transaction((tx) => annulerCommandeTx(tx, orderId));
}

/**
 * Compensation (B1) : la session Stripe n'a pas pu être créée juste après la commande. On défait la commande,
 * dans UNE transaction : commande CANCELED, stock rendu (RM-21) et panier remis comme avant, pour que le client
 * puisse simplement réessayer « Passer la commande ».
 * Seulement si la commande appartient à ce client, est encore PENDING et n'a AUCUNE session Stripe enregistrée
 * (vérifié dans la requête d'annulation elle-même) : une commande qui a une session peut être payée, elle n'est
 * jamais annulée ici. Retourne false si rien n'a été défait.
 */
export async function compenserEchecPaiement(userId: string, orderId: string): Promise<boolean> {
  return prisma.$transaction(
    async (tx) => {
      const annulee = await annulerCommandeTx(tx, orderId, { userId, stripeSessionId: null });
      if (!annulee) return false;

      await remettreLignesAuPanierTx(tx, userId, orderId);
      return true;
    },
    { timeout: 10_000 },
  );
}

/**
 * Remet les produits d'une commande dans le panier du client, dans la transaction de l'appelant : mêmes produits,
 * mêmes quantités. Seulement le panier : ni prix (RM-08 : relu dans la base à la prochaine commande), ni stock
 * (revérifié par creerCommande). Un produit supprimé ou désactivé du catalogue est sauté (RM-22). Si le client a déjà
 * remis un produit dans son panier entre-temps, sa quantité actuelle est gardée. Retourne le nombre de produits remis.
 */
async function remettreLignesAuPanierTx(tx: Prisma.TransactionClient, userId: string, orderId: string): Promise<number> {
  const items = await tx.orderItem.findMany({
    where: { orderId, product: { is: { isActive: true } } },
    select: { productId: true, quantite: true },
  });
  if (items.length === 0) return 0;

  const panier = await tx.panier.upsert({
    where: { userId },
    create: { userId },
    update: {},
    select: { id: true },
  });
  for (const { productId, quantite } of items) {
    if (!productId) continue;
    await tx.panierItem.upsert({
      where: { panierId_productId: { panierId: panier.id, productId } },
      create: { panierId: panier.id, productId, quantite },
      update: {},
    });
  }
  return items.length;
}

export type ResultatRemisePanier = { ok: true } | { ok: false; message: string };

/**
 * Bouton « Remettre les articles dans le panier » d'une commande qui ne peut plus être payée : annulée, ou encore
 * PENDING mais dont la réservation est finie (RM-21). Le client repasse ensuite la commande depuis son panier.
 * Commande filtrée par userId (RM-14). Rien n'est changé dans la commande elle-même.
 */
export async function remettreCommandeAuPanier(
  userId: string,
  orderId: string,
  maintenant: Date = new Date(),
): Promise<ResultatRemisePanier> {
  return prisma.$transaction(
    async (tx) => {
      const commande = await tx.order.findFirst({
        where: { id: orderId, userId },
        select: { status: true, reservedUntil: true },
      });
      if (!commande) return { ok: false, message: "Commande introuvable." };

      const expiree = commande.status === "PENDING" && (!commande.reservedUntil || commande.reservedUntil <= maintenant);
      if (commande.status !== "CANCELED" && !expiree) {
        return { ok: false, message: "Seule une commande annulée ou expirée peut être remise dans le panier." };
      }

      const nbRemis = await remettreLignesAuPanierTx(tx, userId, orderId);
      if (nbRemis === 0) return { ok: false, message: "Aucun produit de cette commande n'est encore disponible." };
      return { ok: true };
    },
    { timeout: 10_000 },
  );
}

/**
 * Annule les commandes PENDING dont la réservation est finie et qui n'ont jamais eu de session Stripe (RM-21).
 * Celles qui ont une session sont annulées par le webhook checkout.session.expired. Une transaction par commande :
 * une erreur sur l'une n'empêche pas les autres, ni la page qui a appelé cette fonction.
 */
export async function annulerCommandesExpirees(maintenant: Date = new Date()): Promise<void> {
  const expirees = await prisma.order.findMany({
    where: { status: "PENDING", reservedUntil: { lt: maintenant }, stripeSessionId: null },
    select: { id: true },
  });
  for (const { id } of expirees) {
    try {
      await annulerCommande(id);
    } catch (erreur) {
      console.error(`Impossible d'annuler la commande expirée ${id} :`, erreur);
    }
  }
}

/** Les commandes de cet utilisateur, de la plus récente à la plus ancienne (US-11, RM-14 : filtrées par userId). */
export async function listerCommandes(userId: string) {
  await annulerCommandesExpirees();
  return prisma.order.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      createdAt: true,
      totalCents: true,
      status: true,
      reservedUntil: true, // pour afficher « Annulée » quand la réservation est finie
      _count: { select: { items: true } }, // nombre de lignes de la commande
    },
  });
}

/** Une commande de cet utilisateur, avec ses lignes ; null si elle n'existe pas ou appartient à un autre client (RM-14). */
export async function lireCommande(userId: string, orderId: string) {
  return lireCommandeAvecLignes(userId, orderId);
}

/** Une commande lue par lireCommande (affichée par app/commandes/_composants/DetailCommande.tsx). */
export type CommandeDetail = NonNullable<Awaited<ReturnType<typeof lireCommandeAvecLignes>>>;

/**
 * L'identifiant de la commande de cet utilisateur liée à une session Stripe (page /paiement/succes, B2) ; null sinon.
 * La session actuelle est dans Order.stripeSessionId ; une session plus ancienne (tentative précédente, US-10)
 * reste dans Payment.stripeSessionId. Filtrée par userId (RM-14) : la session d'un autre client ne donne rien.
 */
export async function trouverCommandeParSession(userId: string, sessionId: string): Promise<string | null> {
  const commande = await prisma.order.findFirst({
    where: {
      userId,
      OR: [{ stripeSessionId: sessionId }, { payments: { some: { stripeSessionId: sessionId } } }],
    },
    select: { id: true },
  });
  return commande?.id ?? null;
}

async function lireCommandeAvecLignes(userId: string, orderId: string) {
  await annulerCommandesExpirees();
  return prisma.order.findFirst({
    where: { id: orderId, userId },
    select: {
      id: true,
      status: true,
      subtotalCents: true,
      tpsCents: true,
      tvqCents: true,
      totalCents: true,
      reservedUntil: true,
      createdAt: true,
      items: {
        orderBy: { productName: "asc" },
        select: { id: true, productName: true, saleFormat: true, unitPriceCents: true, quantite: true },
      },
      payments: { orderBy: { createdAt: "desc" }, take: 1, select: { status: true } }, // statut du dernier paiement
    },
  });
}
