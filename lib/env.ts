// Lecture validée des variables d'environnement (ENF-02).
// "server-only" : importer ce fichier dans un composant client fait échouer le build,
// pour que les clés secrètes ne soient jamais envoyées au navigateur.
import "server-only";

import {
  schemaEnvBase,
  schemaEnvStripe,
  validerEnv,
  type EnvBase,
  type EnvStripe,
} from "@/lib/validation/env";

// Validation paresseuse : faite au premier appel seulement, puis gardée en mémoire.
// (Une constante validée à l'import ferait planter tout fichier qui importe lib/prisma.ts, tests compris.)
let base: EnvBase | undefined;
let stripe: EnvStripe | undefined;

export function envBase(): EnvBase {
  base ??= validerEnv(schemaEnvBase, process.env);
  return base;
}

// Utilisée par le paiement seulement : le site démarre même sans clés Stripe.
export function envStripe(): EnvStripe {
  stripe ??= validerEnv(schemaEnvStripe, process.env);
  return stripe;
}
