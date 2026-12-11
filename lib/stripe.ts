// Client Stripe (US-08). Côté serveur seulement : la clé secrète ne doit jamais aller au navigateur (ENF-02).
import "server-only";

import Stripe from "stripe";
import { envStripe } from "@/lib/env";

// Création paresseuse : le site démarre (et le build passe) même sans clés Stripe.
// La clé est validée (sk_test_ obligatoire) au premier paiement seulement.
let client: Stripe | undefined;

// Version de l'API fixée (B1) : une nouvelle version de Stripe ne change pas le comportement sans qu'on le décide.
// C'est la version du paquet stripe installé (23.x) ; la changer en même temps que le paquet.
export const VERSION_API_STRIPE = "2026-11-18.endive";

export function stripe(): Stripe {
  client ??= new Stripe(envStripe().STRIPE_SECRET_KEY, {
    apiVersion: VERSION_API_STRIPE,
    // Coupure réseau : le SDK renvoie la même requête, avec la même clé d'idempotence (voir lib/services/paiement.ts).
    maxNetworkRetries: 2,
  });
  return client;
}
