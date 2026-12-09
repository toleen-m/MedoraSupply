import { describe, expect, it } from "vitest";
import { schemaEnvBase, schemaEnvStripe, validerEnv } from "./env";

// Valeurs factices : aucune vraie clé dans le code.
const BASE_VALIDE = {
  DATABASE_URL: "postgresql://user:motdepasse@localhost:5432/medora",
  NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: "pk_test_factice",
  CLERK_SECRET_KEY: "sk_test_factice",
  NEXT_PUBLIC_APP_URL: "http://localhost:3000",
};

const STRIPE_VALIDE = {
  STRIPE_SECRET_KEY: "sk_test_factice",
  STRIPE_WEBHOOK_SECRET: "whsec_factice",
};

function messageErreur(fn: () => unknown): string {
  try {
    fn();
  } catch (e) {
    return (e as Error).message;
  }
  throw new Error("Une erreur était attendue");
}

describe("schemaEnvBase", () => {
  it("accepte des variables valides", () => {
    expect(validerEnv(schemaEnvBase, BASE_VALIDE)).toEqual(BASE_VALIDE);
  });

  it("accepte postgres:// et une adresse https", () => {
    const env = {
      ...BASE_VALIDE,
      DATABASE_URL: "postgres://u:p@h/db",
      NEXT_PUBLIC_APP_URL: "https://medorasupply.vercel.app",
    };
    expect(() => validerEnv(schemaEnvBase, env)).not.toThrow();
  });

  it("ignore les autres variables de process.env", () => {
    const resultat = validerEnv(schemaEnvBase, { ...BASE_VALIDE, PATH: "/usr/bin" });
    expect(resultat).not.toHaveProperty("PATH");
  });

  it("nomme la variable manquante", () => {
    const env: Record<string, string> = { ...BASE_VALIDE };
    delete env.CLERK_SECRET_KEY;
    expect(messageErreur(() => validerEnv(schemaEnvBase, env))).toContain("CLERK_SECRET_KEY");
  });

  it("refuse une variable vide", () => {
    const env = { ...BASE_VALIDE, DATABASE_URL: "   " };
    expect(messageErreur(() => validerEnv(schemaEnvBase, env))).toContain("DATABASE_URL est obligatoire");
  });

  it("refuse une DATABASE_URL qui n'est pas PostgreSQL", () => {
    const env = { ...BASE_VALIDE, DATABASE_URL: "mysql://u:p@h/db" };
    expect(messageErreur(() => validerEnv(schemaEnvBase, env))).toContain("DATABASE_URL doit commencer par");
  });

  it("refuse une clé Clerk de production", () => {
    const env = { ...BASE_VALIDE, CLERK_SECRET_KEY: "sk_live_factice" };
    expect(messageErreur(() => validerEnv(schemaEnvBase, env))).toContain("CLERK_SECRET_KEY doit commencer par sk_test_");
  });

  it("refuse une NEXT_PUBLIC_APP_URL qui n'est pas une adresse http(s)", () => {
    for (const adresse of ["localhost:3000", "ftp://exemple.ca", "pas une adresse"]) {
      const env = { ...BASE_VALIDE, NEXT_PUBLIC_APP_URL: adresse };
      expect(messageErreur(() => validerEnv(schemaEnvBase, env))).toContain("NEXT_PUBLIC_APP_URL");
    }
  });

  it("liste toutes les variables manquantes d'un coup", () => {
    const message = messageErreur(() => validerEnv(schemaEnvBase, {}));
    for (const nom of Object.keys(BASE_VALIDE)) expect(message).toContain(nom);
  });
});

describe("schemaEnvStripe", () => {
  it("accepte des clés de test", () => {
    expect(validerEnv(schemaEnvStripe, STRIPE_VALIDE)).toEqual(STRIPE_VALIDE);
  });

  it("refuse une clé Stripe de production (sk_live_)", () => {
    const env = { ...STRIPE_VALIDE, STRIPE_SECRET_KEY: "sk_live_factice" };
    expect(messageErreur(() => validerEnv(schemaEnvStripe, env))).toContain("sk_live_");
  });

  it("refuse un secret de webhook sans whsec_", () => {
    const env = { ...STRIPE_VALIDE, STRIPE_WEBHOOK_SECRET: "secret_factice" };
    expect(messageErreur(() => validerEnv(schemaEnvStripe, env))).toContain("STRIPE_WEBHOOK_SECRET doit commencer par whsec_");
  });

  it("n'exige pas les variables de base (et inversement)", () => {
    expect(() => validerEnv(schemaEnvStripe, STRIPE_VALIDE)).not.toThrow();
    expect(() => validerEnv(schemaEnvBase, BASE_VALIDE)).not.toThrow();
  });
});

describe("sécurité des messages (ENF-02)", () => {
  it("n'affiche jamais la valeur d'une variable invalide", () => {
    const secret = "sk_live_TRES_SECRETE_123";
    const urlSecrete = "mysql://admin:MOT_DE_PASSE_SECRET@h/db";
    const messageStripe = messageErreur(() =>
      validerEnv(schemaEnvStripe, { ...STRIPE_VALIDE, STRIPE_SECRET_KEY: secret }),
    );
    const messageBase = messageErreur(() =>
      validerEnv(schemaEnvBase, { ...BASE_VALIDE, DATABASE_URL: urlSecrete, NEXT_PUBLIC_APP_URL: "SECRET_URL" }),
    );
    expect(messageStripe).not.toContain("TRES_SECRETE");
    expect(messageBase).not.toContain("MOT_DE_PASSE_SECRET");
    expect(messageBase).not.toContain("SECRET_URL");
  });
});
