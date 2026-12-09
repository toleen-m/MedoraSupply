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
};

export type EtatPaiement = {
  titre: string;
  message: string;
  peutPayer: boolean;
  peutActualiser: boolean;
};

export function choisirEtatPaiement({
  statut,
  dernierPaiement,
  reservationExpiree,
  retourStripe,
  annuleParClient,
}: EntreeEtatPaiement): EtatPaiement {
  // 1 à 3 : statuts finaux, prioritaires sur tout paramètre d'adresse (PAID l'emporte même avec paiement=annule).
  if (statut === "PAID") {
    return {
      titre: "Paiement confirmé",
      message: "Votre paiement a été confirmé. Voici le détail de votre commande.",
      peutPayer: false,
      peutActualiser: false,
    };
  }
  if (statut === "REFUNDED") {
    return { titre: "Commande remboursée", message: "Cette commande a été remboursée.", peutPayer: false, peutActualiser: false };
  }
  if (statut === "CANCELED") {
    return { titre: "Commande annulée", message: "Cette commande a été annulée.", peutPayer: false, peutActualiser: false };
  }

  // Ici, statut === "PENDING".
  if (reservationExpiree) {
    return {
      titre: "Réservation expirée",
      message: "La réservation a expiré, repassez votre commande depuis le panier.",
      peutPayer: false,
      peutActualiser: false,
    };
  }
  if (dernierPaiement === "FAILED") {
    return {
      titre: "Paiement refusé",
      message: "Le paiement n'a pas été accepté. Vous pouvez réessayer.",
      peutPayer: true,
      peutActualiser: false,
    };
  }
  if (retourStripe) {
    return {
      titre: "Paiement en cours de vérification",
      message: "Nous attendons la confirmation de Stripe. Actualisez la page dans quelques instants.",
      peutPayer: false,
      peutActualiser: true,
    };
  }
  if (annuleParClient) {
    return {
      titre: "Paiement non terminé",
      message: "Le paiement n'a pas été terminé. Vous pouvez le reprendre tant que la réservation est active.",
      peutPayer: true,
      peutActualiser: false,
    };
  }
  return {
    titre: "En attente de paiement",
    message: "Le stock de vos produits est réservé. La commande sera annulée à la fin de la réservation si elle n'est pas payée.",
    peutPayer: true,
    peutActualiser: false,
  };
}
