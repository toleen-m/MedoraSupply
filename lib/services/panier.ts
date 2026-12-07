// Service du panier (US-06, US-07, A2) : seule couche qui lit et modifie Panier / PanierItem.
// Règles : RM-02 (stock), RM-05 (ligne = priceCents × quantite), RM-06 (taxes), RM-08 (prix lus dans la base),
// RM-09 (cents), RM-14 (chaque requête est filtrée par userId : jamais le panier d'un autre), RM-22, RM-26.
// Les erreurs prévues sont retournées en message français ({ ok: false }) au lieu d'être lancées (pas d'erreur 500).

import { Prisma } from "@/app/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { calculerTaxes, MONTANT_MAX_CENTS, type Taxes } from "@/lib/taxes";
import { QUANTITE_MAX } from "@/lib/validation/panier";

export type ResultatPanier = { ok: boolean; message: string };

const PRODUIT_INDISPONIBLE = "Ce produit n'est pas disponible.";
const PAS_DANS_LE_PANIER = "Ce produit n'est pas dans votre panier.";
const PANIER_MODIFIE = "Votre panier a été modifié entre-temps. Veuillez réessayer.";

function quantiteValide(quantite: number): boolean {
  return Number.isInteger(quantite) && quantite >= 1 && quantite <= QUANTITE_MAX;
}

function messageStock(stock: number): string {
  if (stock === 0) return "Ce produit est en rupture de stock.";
  return `Stock insuffisant : il reste ${stock} unité${stock > 1 ? "s" : ""} disponible${stock > 1 ? "s" : ""}.`;
}

/** Erreurs Prisma prévues (course entre deux requêtes, ligne supprimée) -> message ; les autres sont relancées. */
function erreurPrevue(erreur: unknown): ResultatPanier | null {
  if (erreur instanceof Prisma.PrismaClientKnownRequestError) {
    if (erreur.code === "P2002" || erreur.code === "P2025") return { ok: false, message: PANIER_MODIFIE };
    if (erreur.code === "P2003") return { ok: false, message: PRODUIT_INDISPONIBLE };
  }
  return null;
}

/** Ajoute une quantité d'un produit ; si le produit est déjà dans le panier, la quantité totale est vérifiée. */
export async function ajouterAuPanier(userId: string, productId: string, quantite: number): Promise<ResultatPanier> {
  if (!quantiteValide(quantite)) {
    return { ok: false, message: `La quantité doit être un nombre entier entre 1 et ${QUANTITE_MAX}.` };
  }

  try {
    const produit = await prisma.product.findUnique({
      where: { id: productId },
      select: { stock: true, isActive: true },
    });
    if (!produit || !produit.isActive) return { ok: false, message: PRODUIT_INDISPONIBLE };

    // Au plus un panier par utilisateur (Panier.userId est unique).
    const panier = await prisma.panier.upsert({
      where: { userId },
      create: { userId },
      update: {},
      select: { id: true },
    });

    const existant = await prisma.panierItem.findUnique({
      where: { panierId_productId: { panierId: panier.id, productId } },
      select: { id: true, quantite: true },
    });
    const dejaDansLePanier = existant?.quantite ?? 0;
    const total = dejaDansLePanier + quantite;

    if (total > QUANTITE_MAX) {
      return {
        ok: false,
        message: `Vous avez déjà ${dejaDansLePanier} unité(s) de ce produit dans votre panier : le maximum est de ${QUANTITE_MAX}.`,
      };
    }
    if (total > produit.stock) {
      const suite = dejaDansLePanier > 0 ? ` Vous en avez déjà ${dejaDansLePanier} dans votre panier.` : "";
      return { ok: false, message: messageStock(produit.stock) + suite };
    }

    if (existant) {
      // La condition sur l'ancienne quantité évite d'écraser un ajout fait en même temps dans un autre onglet.
      const { count } = await prisma.panierItem.updateMany({
        where: { id: existant.id, quantite: existant.quantite },
        data: { quantite: total },
      });
      if (count === 0) return { ok: false, message: PANIER_MODIFIE };
    } else {
      await prisma.panierItem.create({ data: { panierId: panier.id, productId, quantite } });
    }

    return { ok: true, message: "Le produit a été ajouté à votre panier." };
  } catch (erreur) {
    const resultat = erreurPrevue(erreur);
    if (resultat) return resultat;
    throw erreur;
  }
}

/** Remplace la quantité d'un produit déjà présent dans le panier de cet utilisateur. */
export async function modifierQuantite(userId: string, productId: string, quantite: number): Promise<ResultatPanier> {
  if (!quantiteValide(quantite)) {
    return { ok: false, message: `La quantité doit être un nombre entier entre 1 et ${QUANTITE_MAX}.` };
  }

  try {
    // Le filtre panier.userId garantit qu'on ne touche jamais au panier d'un autre client (RM-14).
    const ligne = await prisma.panierItem.findFirst({
      where: { productId, panier: { userId } },
      select: { id: true, product: { select: { stock: true, isActive: true } } },
    });
    if (!ligne) return { ok: false, message: PAS_DANS_LE_PANIER };
    if (!ligne.product.isActive) {
      return { ok: false, message: "Ce produit n'est plus disponible. Veuillez le retirer de votre panier." };
    }
    if (quantite > ligne.product.stock) return { ok: false, message: messageStock(ligne.product.stock) };

    await prisma.panierItem.update({ where: { id: ligne.id }, data: { quantite } });
    return { ok: true, message: "La quantité a été mise à jour." };
  } catch (erreur) {
    const resultat = erreurPrevue(erreur);
    if (resultat) return resultat;
    throw erreur;
  }
}

/** Retire un produit du panier de cet utilisateur. */
export async function retirerDuPanier(userId: string, productId: string): Promise<ResultatPanier> {
  const { count } = await prisma.panierItem.deleteMany({
    where: { productId, panier: { userId } },
  });
  if (count === 0) return { ok: false, message: PAS_DANS_LE_PANIER };
  return { ok: true, message: "Le produit a été retiré de votre panier." };
}

export type LignePanier = {
  productId: string;
  nom: string;
  saleFormat: string;
  prixUnitaireCents: number;
  quantite: number;
  montantCents: number;
  stock: number;
  /** Raison pour laquelle la ligne ne peut pas être commandée telle quelle (produit inactif, stock insuffisant). */
  avertissement: string | null;
};

export type PanierLu = {
  lignes: LignePanier[];
  /** null si le panier est vide ou si le sous-total dépasse le plafond (RM-25). */
  totaux: Taxes | null;
  /** false si une ligne a un avertissement : le panier doit être corrigé avant de commander. */
  peutCommander: boolean;
  erreur: string | null;
};

/** Le panier de cet utilisateur, avec les prix actuels lus dans la base et les taxes calculées en cents. */
export async function lirePanier(userId: string): Promise<PanierLu> {
  const panier = await prisma.panier.findUnique({
    where: { userId },
    select: {
      items: {
        orderBy: { product: { name: "asc" } },
        select: {
          quantite: true,
          product: {
            select: { id: true, name: true, saleFormat: true, priceCents: true, stock: true, isActive: true },
          },
        },
      },
    },
  });

  const lignes: LignePanier[] = (panier?.items ?? []).map(({ quantite, product }) => {
    let avertissement: string | null = null;
    if (!product.isActive) avertissement = "Ce produit n'est plus disponible. Veuillez le retirer de votre panier.";
    else if (quantite > product.stock) avertissement = messageStock(product.stock);

    return {
      productId: product.id,
      nom: product.name,
      saleFormat: product.saleFormat,
      prixUnitaireCents: product.priceCents,
      quantite,
      montantCents: product.priceCents * quantite, // RM-05
      stock: product.stock,
      avertissement,
    };
  });

  if (lignes.length === 0) return { lignes, totaux: null, peutCommander: false, erreur: null };

  const sousTotalCents = lignes.reduce((somme, ligne) => somme + ligne.montantCents, 0);
  const peutCommander = lignes.every((ligne) => ligne.avertissement === null);

  // calculerTaxes() refuse un sous-total au-delà de 1 000 000 $ (RM-25) : on l'annonce au lieu de planter.
  if (sousTotalCents > MONTANT_MAX_CENTS) {
    return {
      lignes,
      totaux: null,
      peutCommander: false,
      erreur: "Le sous-total dépasse 1 000 000 $. Veuillez réduire les quantités.",
    };
  }

  return { lignes, totaux: calculerTaxes(sousTotalCents), peutCommander, erreur: null };
}
