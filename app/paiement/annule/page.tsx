// Page de retour de Stripe quand le client quitte la page de paiement (B2, US-08 critère 4) :
// /paiement/annule?commande=<id>. Le paramètre est validé avec Zod ; la commande est lue pour le client connecté
// seulement (RM-14). La page explique que la commande n'est pas payée et jusqu'à quelle heure (heure de Montréal)
// le stock reste réservé ; le bouton « Payer » permet de reprendre le paiement. Rien n'est modifié ici.

import { notFound } from "next/navigation";
import { Suspense } from "react";
import { exigerUtilisateur } from "@/lib/acces";
import { lireCommande } from "@/lib/services/commande";
import { retourAnnuleParamsSchema } from "@/lib/validation/commande";
import { DetailCommande } from "@/app/commandes/_composants/DetailCommande";

export const metadata = { title: "Paiement non terminé | MedoraSupply" };

export default function PagePaiementAnnule({ searchParams }: PageProps<"/paiement/annule">) {
  return (
    <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-10 sm:px-6">
      <Suspense
        fallback={
          <div className="rounded-2xl border border-zinc-200 bg-white p-8 text-center text-zinc-600 shadow-sm">
            Chargement de la commande…
          </div>
        }
      >
        <RetourAnnulation searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function RetourAnnulation({ searchParams }: Pick<PageProps<"/paiement/annule">, "searchParams">) {
  const user = await exigerUtilisateur(); // RM-01

  const parametres = retourAnnuleParamsSchema.safeParse(await searchParams);
  if (!parametres.success) notFound(); // paramètre absent ou mal formé : « introuvable », jamais une erreur 500

  const commande = await lireCommande(user.id, parametres.data.commande); // filtrée par userId (RM-14)
  if (!commande) notFound();

  return <DetailCommande commande={commande} retourStripe={false} annuleParClient maintenant={new Date()} />;
}
