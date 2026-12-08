import { describe, expect, it } from "vitest";
import { filtreCommandesAdminSchema } from "./admin";

const filtre = (params: unknown) => filtreCommandesAdminSchema.parse(params);

describe("filtreCommandesAdminSchema", () => {
  it.each(["PENDING", "PAID", "CANCELED", "REFUNDED"])("statut %s -> accepté", (statut) => {
    expect(filtre({ statut })).toEqual({ statut });
  });

  it("aucun filtre -> statut undefined (toutes les commandes)", () => {
    expect(filtre({}).statut).toBeUndefined();
  });

  it.each(["PIZZA", "paid", "", ["PAID", "PENDING"], 42, null])("valeur invalide %j -> ignorée", (statut) => {
    expect(filtre({ statut }).statut).toBeUndefined();
  });
});
