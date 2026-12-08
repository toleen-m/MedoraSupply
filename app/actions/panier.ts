"use server";

// Server Actions du panier (US-06). Ordre dans chaque action :
// 1. exigerUtilisateur() (RM-01) ; 2. validation Zod du FormData ; 3. appel du service ; 4. revalidation de /panier.
// L'identifiant de l'utilisateur vient toujours de la session, jamais du formulaire (RM-14).
// Signature (étatPrécédent, formData) : utilisable directement avec useActionState.

import { revalidatePath } from "next/cache";
import { exigerUtilisateur } from "@/lib/acces";
import { ajouterAuPanier, modifierQuantite, retirerDuPanier, type ResultatPanier } from "@/lib/services/panier";
import { lignePanierSchema, retraitPanierSchema } from "@/lib/validation/panier";

export type EtatPanier = ResultatPanier | null;

const ERREUR_INATTENDUE = "Une erreur est survenue. Veuillez réessayer.";

/** Exécute le service sans laisser une erreur imprévue devenir une page d'erreur 500. */
async function executer(operation: () => Promise<ResultatPanier>): Promise<ResultatPanier> {
  try {
    const resultat = await operation();
    if (resultat.ok) revalidatePath("/panier");
    return resultat;
  } catch (erreur) {
    console.error("Erreur du panier :", erreur);
    return { ok: false, message: ERREUR_INATTENDUE };
  }
}

export async function ajouterAuPanierAction(_etat: EtatPanier, formData: FormData): Promise<ResultatPanier> {
  const user = await exigerUtilisateur();

  const donnees = lignePanierSchema.safeParse(Object.fromEntries(formData));
  if (!donnees.success) return { ok: false, message: donnees.error.issues[0].message };

  const { productId, quantite } = donnees.data;
  return executer(() => ajouterAuPanier(user.id, productId, quantite));
}

export async function modifierQuantiteAction(_etat: EtatPanier, formData: FormData): Promise<ResultatPanier> {
  const user = await exigerUtilisateur();

  const donnees = lignePanierSchema.safeParse(Object.fromEntries(formData));
  if (!donnees.success) return { ok: false, message: donnees.error.issues[0].message };

  const { productId, quantite } = donnees.data;
  return executer(() => modifierQuantite(user.id, productId, quantite));
}

export async function retirerDuPanierAction(_etat: EtatPanier, formData: FormData): Promise<ResultatPanier> {
  const user = await exigerUtilisateur();

  const donnees = retraitPanierSchema.safeParse(Object.fromEntries(formData));
  if (!donnees.success) return { ok: false, message: donnees.error.issues[0].message };

  return executer(() => retirerDuPanier(user.id, donnees.data.productId));
}
