// État affiché sur la page d'une commande, au retour de Stripe ou lors d'une consultation (US-09, US-10).
// Fonction pure : aucune lecture de la base ni de l'heure, tout arrive en paramètres (facile à tester).
// Un session_id dans l'adresse ne confirme JAMAIS un paiement : seul le webhook Stripe signé fait passer
// la commande à PAID (RM-11). Ici, il sert seulement à dire « vérification en cours ».

import type { OrderStatus, PaymentStatus } from "@/app/generated/prisma/enums";

export type EntreeEtatPaiement = {
  statut: OrderStatus;
  /** Statut du dernier paiement de la commande ; null s'il n'y en a aucun. */
  dernierPaiement: PaymentStatus | null;
  reservationExpiree: boolean;
  /** Le retour Stripe contient un session_id (valeur jamais utilisée pour vérifier quoi que ce soit). */
  retourStripe: boolean;
  /** Le retour Stripe contient paiement=annule (le client a quitté la page de paiement). */
  annuleParClient: boolean;
  /** Heure de fin de réservation déjà formatée (ex. « 14:35 »), pour le message par défaut. */
  heureReservation?: string;
};

export type EtatPaiement = {
  titre: string;
  message: string;
  peutPayer: boolean;
  peutActualiser: boolean;
  /** Commande qui ne peut plus être payée (annulée ou réservation expirée) : bouton « Remettre les articles dans le panier ». */
  peutRemettreAuPanier: boolean;
};

export function choisirEtatPaiement({
  statut,
  dernierPaiement,
  reservationExpiree,
  retourStripe,
  annuleParClient,
  heureReservation,
}: EntreeEtatPaiement): EtatPaiement {
  // 1 à 3 : statuts finaux, prioritaires sur tout paramètre d'adresse (PAID l'emporte même avec paiement=annule).
  if (statut === "PAID") {
    return {
      titre: "Paiement confirmé",
      message: "Votre paiement a été confirmé. Voici le détail de votre commande.",
      peutPayer: false,
      peutActualiser: false,
      peutRemettreAuPanier: false,
    };
  }
  if (statut === "REFUNDED") {
    return {
      titre: "Commande remboursée",
      message: "Cette commande a été remboursée.",
      peutPayer: false,
      peutActualiser: false,
      peutRemettreAuPanier: false,
    };
  }
  if (statut === "CANCELED") {
    return {
      titre: "Commande annulée",
      message: "Cette commande a été annulée. Vous pouvez remettre ses articles dans votre panier pour la repasser.",
      peutPayer: false,
      peutActualiser: false,
      peutRemettreAuPanier: true,
    };
  }

  // Ici, statut === "PENDING". Un session_id (retour de Stripe) passe avant la réservation expirée et avant un
  // ancien refus : le client a pu payer juste avant l'expiration, et c'est le webhook signé qui tranchera
  // l'état final du paiement. Le session_id lui-même ne confirme rien.
  if (retourStripe) {
    return {
      titre: "Paiement en cours de vérification",
      message: "Nous attendons la confirmation de Stripe. Actualisez la page dans quelques instants.",
      peutPayer: false,
      peutActualiser: true,
      peutRemettreAuPanier: false,
    };
  }
  if (reservationExpiree) {
    return {
      titre: "Réservation expirée",
      message:
        "La réservation a expiré : cette commande ne peut plus être payée. Remettez ses articles dans votre panier pour la repasser.",
      peutPayer: false,
      peutActualiser: false,
      peutRemettreAuPanier: true,
    };
  }
  if (dernierPaiement === "FAILED") {
    return {
      titre: "Paiement refusé",
      message: "Le paiement n'a pas été accepté. Vous pouvez réessayer.",
      peutPayer: true,
      peutActualiser: false,
      peutRemettreAuPanier: false,
    };
  }
  if (annuleParClient) {
    return {
      titre: "Paiement non terminé",
      // B2 : l'heure limite de la réservation, à l'heure de Montréal (formaterHeure : America/Toronto).
      message: heureReservation
        ? `Le paiement n'a pas été terminé : votre commande n'est pas payée. Le stock de vos produits reste réservé jusqu'à ${heureReservation} (heure de Montréal) ; vous pouvez reprendre le paiement d'ici là. Après cette heure, la commande sera annulée.`
        : "Le paiement n'a pas été terminé. Vous pouvez le reprendre tant que la réservation est active.",
      peutPayer: true,
      peutActualiser: false,
      peutRemettreAuPanier: false,
    };
  }
  return {
    titre: "En attente de paiement",
    message: heureReservation
      ? `Le stock de vos produits est réservé jusqu'à ${heureReservation}. Après cette heure, la commande sera annulée si elle n'est pas payée.`
      : "Le stock de vos produits est réservé. Après la fin de la réservation, la commande sera annulée si elle n'est pas payée.",
    peutPayer: true,
    peutActualiser: false,
    peutRemettreAuPanier: false,
  };
}
