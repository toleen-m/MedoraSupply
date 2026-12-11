// Page de retour de Stripe après un paiement (B2, US-09) : /paiement/succes?session_id=cs_...
// 1. session_id est validé avec Zod ; 2. la commande est retrouvée par stripeSessionId, pour le client connecté
// seulement (RM-14) ; 3. son état est lu dans la base et affiché.
// Cette page ne marque JAMAIS la commande payée : seul le webhook Stripe signé le fait (RM-11). Tant qu'il n'est pas
// arrivé, elle affiche « Paiement en cours de vérification » (bouton Actualiser), puis « Paiement confirmé ».

import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { exigerUtilisateur } from "@/lib/acces";
import { lireCommande, trouverCommandeParSession } from "@/lib/services/commande";
import { retourSuccesParamsSchema } from "@/lib/validation/commande";
import { DetailCommande } from "@/app/commandes/_composants/DetailCommande";

export const metadata = { title: "Paiement | MedoraSupply" };

export default function PagePaiementSucces({ searchParams }: PageProps<"/paiement/succes">) {
  return (
    <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-10 sm:px-6">
      <Suspense
        fallback={
          <div className="rounded-2xl border border-zinc-200 bg-white p-8 text-center text-zinc-600 shadow-sm">
            Vérification du paiement…
          </div>
        }
      >
        <RetourPaiement searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function RetourPaiement({ searchParams }: Pick<PageProps<"/paiement/succes">, "searchParams">) {
  const user = await exigerUtilisateur(); // RM-01

  const parametres = retourSuccesParamsSchema.safeParse(await searchParams);
  if (!parametres.success) return <PaiementIntrouvable />; // paramètre absent ou mal formé : jamais une erreur 500

  const orderId = await trouverCommandeParSession(user.id, parametres.data.session_id);
  if (!orderId) return <PaiementIntrouvable />; // session inconnue ou d'un autre client

  const commande = await lireCommande(user.id, orderId);
  if (!commande) notFound();

  return <DetailCommande commande={commande} retourStripe annuleParClient={false} maintenant={new Date()} />;
}

function PaiementIntrouvable() {
  return (
    <section role="status" className="flex flex-col gap-3 rounded-md border border-zinc-200 bg-white p-4">
      <h1 className="text-xl font-semibold">Paiement introuvable</h1>
      <p className="text-zinc-700">
        Nous n&apos;avons trouvé aucune commande liée à ce paiement. Vos commandes et leur statut sont dans « Mes
        commandes ».
      </p>
      <Link href="/commandes" className="font-medium text-teal-800 underline">
        Mes commandes
      </Link>
    </section>
  );
}
