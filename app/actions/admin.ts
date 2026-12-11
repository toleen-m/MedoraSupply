"use server";

// Server Actions de l'administration (US-15, RM-16).
// Chaque action vérifie d'abord que l'utilisateur est administrateur sur le serveur (ENF-03) :
// cacher le bouton dans la page ne suffit pas, un client pourrait appeler l'action directement.

import { revalidatePath } from "next/cache";
import { exigerAdmin } from "@/lib/acces";
import { prisma } from "@/lib/prisma";
import { annulerCommande } from "@/lib/services/commande";
import { stripe } from "@/lib/stripe";
import { commandeIdSchema } from "@/lib/validation/commande";

export type EtatAnnulationAdmin = { message: string } | null;

/**
 * Annule une commande PENDING et rend son stock une seule fois (RM-21).
 * annulerCommande() ne change que les commandes PENDING : une commande PAID (ou déjà annulée) retourne false.
 * Si la commande a une session Stripe, elle est d'abord fermée (open) pour qu'elle ne puisse plus être payée ;
 * un paiement terminé (complete) attend la confirmation du webhook ; une erreur de Stripe n'annule rien.
 * L'expiration de la session déclenche ensuite un webhook qui ne rend pas le stock une 2e fois (statut déjà CANCELED).
 */
export async function annulerCommandeAdminAction(
  _etat: EtatAnnulationAdmin,
  formData: FormData,
): Promise<EtatAnnulationAdmin> {
  await exigerAdmin();

  const orderId = commandeIdSchema.safeParse(formData.get("orderId"));
  if (!orderId.success) return { message: "Commande introuvable." };

  const commande = await prisma.order.findUnique({
    where: { id: orderId.data },
    select: { status: true, stripeSessionId: true },
  });
  if (!commande) return { message: "Commande introuvable." };
  if (commande.status !== "PENDING") return { message: "Cette commande ne peut plus être annulée." };

  if (commande.stripeSessionId) {
    try {
      const session = await stripe().checkout.sessions.retrieve(commande.stripeSessionId);
      if (session.status === "complete") return { message: "Le paiement de cette commande est en cours de confirmation." };
      if (session.status === "open") await stripe().checkout.sessions.expire(session.id);
    } catch (erreur) {
      console.error("Erreur Stripe à l'annulation de la commande :", erreur);
      return { message: "Le service de paiement est indisponible pour le moment. Veuillez réessayer." };
    }
  }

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
  if (!annulee) {
    const commandeRelue = await prisma.order.findUnique({
      where: { id: orderId.data },
      select: { status: true },
    });

    if (commandeRelue?.status === "CANCELED") return null;

    return { message: "Cette commande ne peut plus être annulée." };
  }

  return null;
}