import type { ProductCategory } from "@/app/generated/prisma/enums";

const formatCAD = new Intl.NumberFormat("fr-CA", { 
    style: "currency", 
    currency: "CAD" 
});


export function formaterMontant(cents: number): string {
  return formatCAD.format(cents / 100);
}

export const LIBELLES_CATEGORIE: Record<ProductCategory, string> = {
  PROTECTION: "Protection",
  DESINFECTION: "Désinfection",
  SOINS_ET_PANSEMENTS: "Soins et pansements",
  INJECTION: "Injection",
  EQUIPEMENT: "Équipement",
};
