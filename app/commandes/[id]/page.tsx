// Page d'une commande (US-08, US-10, US-11).
// Réservée au client propriétaire : une commande d'un autre client répond « introuvable » (RM-14).
// Avec cacheComponents, tout ce qui lit l'adresse, la session ou la base est dans un <Suspense>.
// Les retours de Stripe ont leurs propres pages (/paiement/succes et /paiement/annule) ; les anciens paramètres
// (?session_id=..., ?paiement=annule) sont encore compris ici pour les liens déjà envoyés.

import { notFound } from "next/navigation";
import { Suspense } from "react";
import { exigerUtilisateur } from "@/lib/acces";
import { lireCommande } from "@/lib/services/commande";
import { commandeIdSchema, retourStripeParamsSchema } from "@/lib/validation/commande";
import { DetailCommande } from "../_composants/DetailCommande";

export const metadata = { title: "Ma commande | MedoraSupply" };

export default function PageCommande({ params, searchParams }: PageProps<"/commandes/[id]">) {
  return (
    <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-10 sm:px-6">
      <Suspense
        fallback={
          <div className="rounded-2xl border border-zinc-200 bg-white p-8 text-center text-zinc-600 shadow-sm">
            Chargement de la commande…
          </div>
        }
      >
        <Commande params={params} searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function Commande({ params, searchParams }: Pick<PageProps<"/commandes/[id]">, "params" | "searchParams">) {
  const user = await exigerUtilisateur(); // RM-01
  const id = commandeIdSchema.safeParse((await params).id);
  if (!id.success) notFound();

  const commande = await lireCommande(user.id, id.data); // filtrée par userId (RM-14)
  if (!commande) notFound();

  // Toute valeur invalide est ignorée. session_id ne prouve rien (RM-11).
  const retour = retourStripeParamsSchema.parse(await searchParams);

  return (
    <DetailCommande
      commande={commande}
      retourStripe={retour.session_id !== undefined}
      annuleParClient={retour.paiement === "annule"}
      maintenant={new Date()}
    />
  );
}
