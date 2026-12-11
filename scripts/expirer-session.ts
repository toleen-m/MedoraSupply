// Provoquer l'expiration d'une session Stripe Checkout pendant les tests (B5).
// Stripe envoie alors checkout.session.expired ; le webhook annule la commande (CANCELED) et rend le stock.
// Il faut que « stripe listen » tourne pour que l'événement arrive au serveur local.
//
// Lancer, avec l'identifiant de la commande (affiché dans l'adresse /commandes/<id>) ou de la session (cs_test_...) :
//   npm run expirer:session -- <idCommande | cs_test_...>
//   (ou : npx tsx --conditions=react-server scripts/expirer-session.ts <id> ; l'option est nécessaire à cause de
//    import "server-only" dans lib/stripe.ts et lib/prisma.ts)

import "dotenv/config";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { stripe } from "@/lib/stripe";

const MANQUANT = "Donner l'identifiant de la commande ou de la session (cs_test_...).";
const argumentSchema = z.string(MANQUANT).trim().min(1, MANQUANT).max(200, "Identifiant trop long.");

async function main() {
  const argument = argumentSchema.safeParse(process.argv[2]);
  if (!argument.success) {
    console.error(argument.error.issues[0]?.message ?? "Identifiant invalide.");
    console.error("Exemple : npm run expirer:session -- cs_test_a1B2c3");
    process.exitCode = 1;
    return;
  }

  // Une session (cs_...) est utilisée telle quelle ; sinon, c'est une commande : on lit sa session dans la base.
  let sessionId = argument.data;
  if (!sessionId.startsWith("cs_")) {
    const commande = await prisma.order.findUnique({
      where: { id: sessionId },
      select: { status: true, stripeSessionId: true },
    });
    if (!commande) throw new Error(`Commande ${sessionId} introuvable.`);
    if (!commande.stripeSessionId) throw new Error(`La commande ${sessionId} n'a pas de session Stripe (statut ${commande.status}).`);
    sessionId = commande.stripeSessionId;
  }

  const session = await stripe().checkout.sessions.retrieve(sessionId);
  if (session.status !== "open") {
    console.log(`La session ${sessionId} n'est pas ouverte (statut Stripe : ${session.status}) : rien à faire.`);
    return;
  }

  await stripe().checkout.sessions.expire(sessionId);
  console.log(`Session ${sessionId} expirée.`);
  console.log("Avec « stripe listen », le terminal doit afficher checkout.session.expired --> [200] :");
  console.log("la commande passe à CANCELED et son stock est rendu.");
}

main()
  .catch((erreur) => {
    console.error(erreur instanceof Error ? erreur.message : erreur);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
