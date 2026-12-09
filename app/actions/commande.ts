"use server";

// Server Actions des commandes (US-08, US-10, UC-08 étapes 4 à 7).
// Aucun montant n'est lu dans le formulaire : le panier et la commande viennent de la base,
// l'utilisateur de la session (RM-08, RM-14). Le navigateur ne peut rien falsifier.

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { exigerUtilisateur } from "@/lib/acces";
import { creerCommande, type ResultatCommande } from "@/lib/services/commande";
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

  const paiement = await essayerPaiement(user.id, resultat.orderId);

  // En dehors des try : redirect() fonctionne en lançant une exception spéciale de Next.js.
  // Si Stripe ne répond pas, la commande existe déjà : le client réessaie depuis sa page (bouton « Payer »).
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
