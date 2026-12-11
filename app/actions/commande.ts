"use server";

// Server Actions des commandes (US-08, US-10, UC-08 étapes 4 à 7).
// Aucun montant n'est lu dans le formulaire : le panier et la commande viennent de la base,
// l'utilisateur de la session (RM-08, RM-14). Le navigateur ne peut rien falsifier.

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { exigerUtilisateur } from "@/lib/acces";
import {
  compenserEchecPaiement,
  creerCommande,
  remettreCommandeAuPanier,
  type ResultatCommande,
  type ResultatRemisePanier,
} from "@/lib/services/commande";
import { demarrerPaiement, type ResultatPaiement } from "@/lib/services/paiement";
import { commandeIdSchema } from "@/lib/validation/commande";

export type EtatCommande = { message: string } | null;

const ERREUR_PAIEMENT = "Le service de paiement est indisponible pour le moment. Veuillez réessayer.";

/** Démarre le paiement ; une erreur de Stripe (réseau, clé) devient un refus avec message. */
async function essayerPaiement(userId: string, orderId: string): Promise<ResultatPaiement> {
  try {
    return await demarrerPaiement(userId, orderId);
  } catch (erreur) {
    console.error("Erreur au démarrage du paiement Stripe :", erreur);
    return { ok: false, message: ERREUR_PAIEMENT };
  }
}

const COMMANDE_COMPENSEE =
  "Le service de paiement est indisponible pour le moment. Votre commande a été annulée et votre panier a été remis : veuillez réessayer.";

/** Compensation ; si elle échoue aussi, la commande reste PENDING et sera annulée à la fin de sa réservation. */
async function essayerCompensation(userId: string, orderId: string): Promise<boolean> {
  try {
    return await compenserEchecPaiement(userId, orderId);
  } catch (erreur) {
    console.error("Erreur pendant la compensation de la commande :", erreur);
    return false;
  }
}

/**
 * « Passer la commande » : crée la commande PENDING, puis envoie le client sur Stripe Checkout.
 * Sans paramètres : useActionState lui passe (état, formData), mais elle n'en a pas besoin.
 */
export async function passerCommandeAction(): Promise<EtatCommande> {
  const user = await exigerUtilisateur(); // RM-01

  let resultat: ResultatCommande;
  try {
    resultat = await creerCommande(user.id);
  } catch (erreur) {
    console.error("Erreur à la création de la commande :", erreur);
    return { message: "Une erreur est survenue. Veuillez réessayer." };
  }

  revalidatePath("/panier"); // vidé si la commande est créée ; périmé (stock changé) sinon
  if (!resultat.ok) return { message: resultat.message };

  let paiement: ResultatPaiement;
  try {
    paiement = await demarrerPaiement(user.id, resultat.orderId);
  } catch (erreur) {
    console.error("Erreur au démarrage du paiement Stripe :", erreur);
    // Compensation (B1) : la commande est défaite (CANCELED, stock rendu, panier remis) dans une transaction.
    if (await essayerCompensation(user.id, resultat.orderId)) {
      revalidatePath("/panier"); // le panier remis s'affiche
      return { message: COMMANDE_COMPENSEE };
    }
    // Rien n'a été défait (ex. une session est déjà enregistrée) : le client réessaie depuis sa commande.
    paiement = { ok: false, message: ERREUR_PAIEMENT };
  }

  // En dehors des try : redirect() fonctionne en lançant une exception spéciale de Next.js.
  redirect(paiement.ok ? paiement.url : `/commandes/${resultat.orderId}`);
}

/** « Payer » depuis la page d'une commande PENDING : reprend ou recrée la session Stripe (US-10). */
export async function payerCommandeAction(_etat: EtatCommande, formData: FormData): Promise<EtatCommande> {
  const user = await exigerUtilisateur(); // RM-01

  const orderId = commandeIdSchema.safeParse(formData.get("orderId"));
  if (!orderId.success) return { message: "Commande introuvable." };

  const paiement = await essayerPaiement(user.id, orderId.data); // filtrée par userId (RM-14)
  if (!paiement.ok) {
    revalidatePath(`/commandes/${orderId.data}`); // la page affichée peut être périmée (statut, réservation)
    return { message: paiement.message };
  }

  redirect(paiement.url);
}

/**
 * « Remettre les articles dans le panier » depuis une commande annulée ou expirée : mêmes produits et quantités,
 * puis le client est envoyé au panier pour repasser la commande. Le service vérifie le propriétaire et le statut.
 */
export async function remettreAuPanierAction(_etat: EtatCommande, formData: FormData): Promise<EtatCommande> {
  const user = await exigerUtilisateur(); // RM-01

  const orderId = commandeIdSchema.safeParse(formData.get("orderId"));
  if (!orderId.success) return { message: "Commande introuvable." };

  let resultat: ResultatRemisePanier;
  try {
    resultat = await remettreCommandeAuPanier(user.id, orderId.data); // filtrée par userId (RM-14)
  } catch (erreur) {
    console.error("Erreur pendant la remise des articles dans le panier :", erreur);
    return { message: "Une erreur est survenue. Veuillez réessayer." };
  }
  if (!resultat.ok) return { message: resultat.message };

  revalidatePath("/panier");
  redirect("/panier"); // en dehors du try : redirect() lance une exception spéciale de Next.js
}
