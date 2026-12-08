"use server";

// Server Action « Passer la commande » (US-08, UC-08 étapes 4 à 6).
// Aucune donnée n'est lue dans le formulaire : le panier vient de la base et l'utilisateur de la session (RM-08, RM-14).
// Il n'y a donc rien à valider avec Zod, et rien que le navigateur puisse falsifier.

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { exigerUtilisateur } from "@/lib/acces";
import { creerCommande, type ResultatCommande } from "@/lib/services/commande";

export type EtatCommande = { message: string } | null;

// Sans paramètres : useActionState lui passe (état, formData), mais elle n'en a pas besoin.
export async function passerCommandeAction(): Promise<EtatCommande> {
  const user = await exigerUtilisateur(); // RM-01

  let resultat: ResultatCommande;
  try {
    resultat = await creerCommande(user.id);
  } catch (erreur) {
    console.error("Erreur à la création de la commande :", erreur);
    return { message: "Une erreur est survenue. Veuillez réessayer." };
  }

  if (!resultat.ok) {
    revalidatePath("/panier"); // le panier affiché peut être périmé (stock changé) : on le rafraîchit
    return { message: resultat.message };
  }

  revalidatePath("/panier");
  // En dehors du try : redirect() fonctionne en lançant une exception spéciale de Next.js.
  redirect(`/commandes/${resultat.orderId}`);
}
