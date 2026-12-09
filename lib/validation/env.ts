import { z } from "zod";

// Validation des variables d'environnement (ENF-02).
// Les messages nomment la variable et la règle, JAMAIS sa valeur : une clé secrète
// ne doit pas se retrouver dans les journaux (terminal, Vercel).

function commencePar(nom: string, ...prefixes: string[]) {
  return z
    .string(`${nom} est obligatoire.`)
    .trim()
    .min(1, `${nom} est obligatoire.`)
    .refine(
      (v) => prefixes.some((p) => v.startsWith(p)),
      `${nom} doit commencer par ${prefixes.join(" ou ")}.`,
    );
}

// Nécessaire au démarrage du site (base de données, Clerk, adresse du site).
export const schemaEnvBase = z.object({
  DATABASE_URL: commencePar("DATABASE_URL", "postgresql://", "postgres://"),
  NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: commencePar("NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY", "pk_test_"),
  CLERK_SECRET_KEY: commencePar("CLERK_SECRET_KEY", "sk_test_"),
  NEXT_PUBLIC_APP_URL: z.url({
    protocol: /^https?$/,
    error: "NEXT_PUBLIC_APP_URL doit être une adresse http(s) (ex. http://localhost:3000).",
  }),
});

// Nécessaire seulement pour le paiement (Stripe Checkout et webhook).
export const schemaEnvStripe = z.object({
  STRIPE_SECRET_KEY: z
    .string("STRIPE_SECRET_KEY est obligatoire.")
    .trim()
    .refine(
      (v) => !v.startsWith("sk_live_"),
      "STRIPE_SECRET_KEY : clé de production (sk_live_) interdite, utilisez une clé de test.",
    )
    .refine((v) => v.startsWith("sk_test_"), "STRIPE_SECRET_KEY doit commencer par sk_test_."),
  STRIPE_WEBHOOK_SECRET: commencePar("STRIPE_WEBHOOK_SECRET", "whsec_"),
});

export type EnvBase = z.infer<typeof schemaEnvBase>;
export type EnvStripe = z.infer<typeof schemaEnvStripe>;

// Valide `source` (en pratique process.env) avec `schema`.
// En cas d'erreur, lance une Error qui liste UNIQUEMENT les noms des variables et les règles.
export function validerEnv<S extends z.ZodType>(
  schema: S,
  source: Record<string, string | undefined>,
): z.infer<S> {
  const resultat = schema.safeParse(source);
  if (resultat.success) return resultat.data;

  const lignes = [...new Set(resultat.error.issues.map((i) => `  - ${i.message}`))];
  throw new Error(`Variables d'environnement invalides :\n${lignes.join("\n")}`);
}
