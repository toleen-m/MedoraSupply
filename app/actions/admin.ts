"use server";

// Server Actions de l'administration (US-14, US-15, RM-15, RM-16).
// Chaque action vérifie d'abord que l'utilisateur est administrateur sur le serveur (ENF-03) :
// cacher le bouton dans la page ne suffit pas, un client pourrait appeler l'action directement.

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { exigerAdmin } from "@/lib/acces";
import { prisma } from "@/lib/prisma";
import { creerProduit } from "@/lib/services/admin-produits";
import { annulerCommande } from "@/lib/services/commande";
import { stripe } from "@/lib/stripe";
import { type ChampProduit, nouveauProduitSchema } from "@/lib/validation/admin";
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

const CHAMPS_PRODUIT: ChampProduit[] = ["name", "description", "category", "prix", "saleFormat", "stock", "imageUrl"];

export type EtatNouveauProduit = {
  /** Un message par champ, affiché sous le champ (useActionState). */
  erreurs?: Partial<Record<ChampProduit, string>>;
  /** Message général (champ inattendu, erreur de la base). */
  message?: string;
  /** Les valeurs saisies, pour remplir de nouveau le formulaire après une erreur. */
  valeurs?: Partial<Record<ChampProduit, string>>;
} | null;

/**
 * « Ajouter une fourniture » (US-14) : administrateur seulement (vérifié ici, sur le serveur), données validées avec
 * Zod (safeParse), puis seul resultat.data est écrit (pas d'assignation de masse). En cas de succès : l'accueil est
 * rafraîchi et l'admin est envoyé sur la fiche du nouveau produit.
 */
export async function ajouterProduitAction(_etat: EtatNouveauProduit, formData: FormData): Promise<EtatNouveauProduit> {
  await exigerAdmin();

  const recu = Object.fromEntries(formData);
  const valeurs: Partial<Record<ChampProduit, string>> = {};
  for (const champ of CHAMPS_PRODUIT) {
    const valeur = recu[champ];
    if (typeof valeur === "string") valeurs[champ] = valeur;
  }

  const resultat = nouveauProduitSchema.safeParse(recu);
  if (!resultat.success) {
    const { formErrors, fieldErrors } = z.flattenError(resultat.error);
    const erreurs: Partial<Record<ChampProduit, string>> = {};
    for (const champ of CHAMPS_PRODUIT) {
      const message = fieldErrors[champ]?.[0];
      if (message) erreurs[champ] = message;
    }
    return { erreurs, message: formErrors[0] ?? "Corrigez les champs indiqués.", valeurs };
  }

  let id: string;
  try {
    const { prix, imageUrl, ...donnees } = resultat.data;
    id = await creerProduit({ ...donnees, priceCents: prix, imageUrl: imageUrl ?? null });
  } catch (erreur) {
    console.error("Erreur à l'ajout d'un produit :", erreur);
    return { message: "Une erreur est survenue. Veuillez réessayer.", valeurs };
  }

  revalidatePath("/");
  redirect(`/produits/${id}`); // en dehors du try : redirect() lance une exception spéciale de Next.js
}
