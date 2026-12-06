import { describe, expect, it } from "vitest";
import { calculerTaxes, MONTANT_MAX_CENTS } from "./taxes";

describe("calculerTaxes (RM-05, RM-06)", () => {
  it("4000 cents -> total 4599", () => {
    expect(calculerTaxes(4000)).toEqual({ base: 4000, tps: 200, tvq: 399, total: 4599 });
  });

  it("2000 cents -> total 2300", () => {
    expect(calculerTaxes(2000)).toEqual({ base: 2000, tps: 100, tvq: 200, total: 2300 });
  });

  it("2900 cents -> total 3334", () => {
    expect(calculerTaxes(2900)).toEqual({ base: 2900, tps: 145, tvq: 289, total: 3334 });
  });

  it("0 cents -> total 0", () => {
    expect(calculerTaxes(0)).toEqual({ base: 0, tps: 0, tvq: 0, total: 0 });
  });

  it("la TVQ n'est pas calculée sur la TPS", () => {
    const { base, tps, tvq } = calculerTaxes(10000);
    expect(tvq).toBe(998); // 9,975 % de 10000 = 997,5 -> 998
    expect(tvq).not.toBe(Math.round((base + tps) * 0.09975)); // 1047 si cumulée
  });

  it("le total est la somme base + TPS + TVQ", () => {
    const t = calculerTaxes(1299);
    expect(t.total).toBe(t.base + t.tps + t.tvq);
    expect(t.total).toBe(1494); // exemple 1 du cahier des charges
  });

  it("-100 -> erreur (montant négatif)", () => {
    expect(() => calculerTaxes(-100)).toThrow();
  });

  it("40.5 -> erreur (pas un entier)", () => {
    expect(() => calculerTaxes(40.5)).toThrow();
  });

  it("1 M$ (plafond) -> accepté", () => {
    expect(calculerTaxes(MONTANT_MAX_CENTS)).toEqual({
      base: 100_000_000,
      tps: 5_000_000,
      tvq: 9_975_000,
      total: 114_975_000,
    });
  });

  it("1 M$ + 1 cent -> erreur (plafond dépassé)", () => {
    expect(() => calculerTaxes(MONTANT_MAX_CENTS + 1)).toThrow();
  });
});
