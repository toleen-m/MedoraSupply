// Webhook Stripe (US-08, US-09, RM-11, RM-13, ENF-08) : POST /api/webhooks/stripe
// Appelé par Stripe, pas par un utilisateur : pas de session Clerk ici. La sécurité vient de la SIGNATURE,
// vérifiée avec STRIPE_WEBHOOK_SECRET avant tout traitement (UC-08 9a, UC-09 6a).
// Réponses : 400 signature invalide (rien n'est traité) ; 500 erreur inattendue (Stripe renverra l'événement) ; 200 sinon.

import type Stripe from "stripe";
import { envStripe } from "@/lib/env";
import { traiterEvenementStripe } from "@/lib/services/webhook";
import { stripe } from "@/lib/stripe";

export async function POST(req: Request) {
  const signature = req.headers.get("stripe-signature");
  if (!signature) return Response.json({ erreur: "Signature manquante." }, { status: 400 });

  // Corps BRUT : la signature porte sur le texte exact envoyé par Stripe (pas de JSON.parse avant).
  const corps = await req.text();

  let secret: string;
  let client: Stripe;
  try {
    secret = envStripe().STRIPE_WEBHOOK_SECRET;
    client = stripe();
  } catch (erreur) {
    // Configuration manquante : ce n'est pas la faute de Stripe -> 500, il réessaiera.
    console.error("Webhook Stripe : configuration invalide.", erreur);
    return Response.json({ erreur: "Configuration du serveur invalide." }, { status: 500 });
  }

  let event: Stripe.Event;
  try {
    event = client.webhooks.constructEvent(corps, signature, secret);
  } catch {
    // On n'affiche ni le corps ni la signature dans les journaux.
    console.warn("Webhook Stripe : signature invalide, événement rejeté.");
    return Response.json({ erreur: "Signature invalide." }, { status: 400 });
  }

  try {
    const resultat = await traiterEvenementStripe(event);
    return Response.json({ recu: true, resultat });
  } catch (erreur) {
    console.error(`Webhook Stripe : échec du traitement de ${event.id} (${event.type}).`, erreur);
    return Response.json({ erreur: "Erreur de traitement." }, { status: 500 });
  }
}
