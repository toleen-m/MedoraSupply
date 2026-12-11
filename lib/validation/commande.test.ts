import { describe, expect, it } from "vitest";
import {
  commandeIdSchema,
  retourAnnuleParamsSchema,
  retourStripeParamsSchema,
  retourSuccesParamsSchema,
} from "./commande";

describe("commandeIdSchema", () => {
  it("identifiant normal -> accepté", () => {
    expect(commandeIdSchema.safeParse("cmxeb0scn000f24vs09nf0wqp").success).toBe(true);
  });

  it("vide, trop long ou pas un texte -> refusé", () => {
    expect(commandeIdSchema.safeParse("").success).toBe(false);
    expect(commandeIdSchema.safeParse("x".repeat(101)).success).toBe(false);
    expect(commandeIdSchema.safeParse(42).success).toBe(false);
  });
});

describe("retourStripeParamsSchema", () => {
  it("paiement=annule -> accepté", () => {
    expect(retourStripeParamsSchema.parse({ paiement: "annule" })).toEqual({
      paiement: "annule",
      session_id: undefined,
    });
  });

  it("paramètres absents -> accepté, tout est undefined", () => {
    expect(retourStripeParamsSchema.parse({})).toEqual({ paiement: undefined, session_id: undefined });
  });

  it("session_id valide -> accepté tel quel, sans être interprété", () => {
    const r = retourStripeParamsSchema.parse({ session_id: "cs_test_abc123" });
    expect(r.session_id).toBe("cs_test_abc123");
    expect(r.paiement).toBeUndefined();
  });

  it("paiement invalide -> ignoré (undefined), sans erreur", () => {
    for (const valeur of ["succes", "ANNULE", "", 42, null, ["annule"]]) {
      const r = retourStripeParamsSchema.safeParse({ paiement: valeur });
      expect(r.success).toBe(true);
      expect(r.data?.paiement).toBeUndefined();
    }
  });

  it("session_id vide -> ignoré (undefined), sans erreur", () => {
    const r = retourStripeParamsSchema.safeParse({ session_id: "" });
    expect(r.success).toBe(true);
    expect(r.data?.session_id).toBeUndefined();
  });

  it("session_id non texte ou tableau -> ignoré (undefined), sans erreur", () => {
    for (const valeur of [42, true, null, {}, ["cs_1", "cs_2"]]) {
      const r = retourStripeParamsSchema.safeParse({ session_id: valeur });
      expect(r.success).toBe(true);
      expect(r.data?.session_id).toBeUndefined();
    }
  });
});

describe("retourSuccesParamsSchema (page /paiement/succes, B2)", () => {
  it("session_id Stripe valide -> accepté", () => {
    const r = retourSuccesParamsSchema.safeParse({ session_id: "cs_test_a1B2c3" });
    expect(r.success).toBe(true);
    expect(r.data?.session_id).toBe("cs_test_a1B2c3");
  });

  it("absent, vide, mal formé, non texte ou tableau -> refusé (la page affiche « Paiement introuvable »)", () => {
    for (const valeur of [undefined, "", "abc", "cs_", "cs_test_1<script>", "{CHECKOUT_SESSION_ID}", 42, ["cs_1", "cs_2"]]) {
      expect(retourSuccesParamsSchema.safeParse({ session_id: valeur }).success).toBe(false);
    }
  });

  it("trop long -> refusé", () => {
    expect(retourSuccesParamsSchema.safeParse({ session_id: `cs_${"a".repeat(300)}` }).success).toBe(false);
  });
});

describe("retourAnnuleParamsSchema (page /paiement/annule, B2)", () => {
  it("identifiant de commande -> accepté", () => {
    expect(retourAnnuleParamsSchema.safeParse({ commande: "cmd_123" }).data?.commande).toBe("cmd_123");
  });

  it("absent, vide ou tableau -> refusé (page « introuvable »)", () => {
    for (const valeur of [undefined, "", "   ", ["a", "b"]]) {
      expect(retourAnnuleParamsSchema.safeParse({ commande: valeur }).success).toBe(false);
    }
  });
});
