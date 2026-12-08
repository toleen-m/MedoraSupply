import { describe, expect, it } from "vitest";
import { commandeIdSchema } from "./commande";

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
