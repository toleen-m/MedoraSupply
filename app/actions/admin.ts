"use server";

// Server Actions de l'administration (US-15, RM-16).
// Chaque action vérifie d'abord que l'utilisateur est administrateur sur le serveur (ENF-03) :
// cacher le bouton dans la page ne suffit pas, un client pourrait appeler l'action directement.

import { revalidatePath } from "next/cache";
import { exigerAdmin } from "@/lib/acces";
import { annulerCommande } from "@/lib/services/commande";
import { commandeIdSchema } from "@/lib/validation/commande";

export type EtatAnnulationAdmin = { message: string } | null;

/**
 * Annule une commande PENDING et rend son stock une seule fois (RM-21).
 * annulerCommande() ne change que les commandes PENDING : une commande PAID (ou déjà annulée) retourne false.
 */
export async function annulerCommandeAdminAction(
  _etat: EtatAnnulationAdmin,
  formData: FormData,
): Promise<EtatAnnulationAdmin> {
  await exigerAdmin();

  const orderId = commandeIdSchema.safeParse(formData.get("orderId"));
  if (!orderId.success) return { message: "Commande introuvable." };

  let annulee: boolean;
  try {
    annulee = await annulerCommande(orderId.data);
  } catch (erreur) {
    console.error("Erreur à l'annulation de la commande :", erreur);
    return { message: "Une erreur est survenue. Veuillez réessayer." };
  }

  // Dans tous les cas, la page affichée peut être périmée (ex. la commande vient d'être payée ou annulée).
  revalidatePath("/admin/commandes");
  revalidatePath(`/admin/commandes/${orderId.data}`);

  if (!annulee) return { message: "Cette commande ne peut plus être annulée." };
  return null;
}
