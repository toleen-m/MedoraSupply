// Client Stripe (US-08). Côté serveur seulement : la clé secrète ne doit jamais aller au navigateur (ENF-02).
import "server-only";

import Stripe from "stripe";
import { envStripe } from "@/lib/env";

// Création paresseuse : le site démarre (et le build passe) même sans clés Stripe.
// La clé est validée (sk_test_ obligatoire) au premier paiement seulement.
let client: Stripe | undefined;

export function stripe(): Stripe {
  client ??= new Stripe(envStripe().STRIPE_SECRET_KEY);
  return client;
}
