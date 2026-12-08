// Paramètres d'adresse du catalogue : /?q=gants&categorie=PROTECTION&page=2 (A3, US-02).
// On part de unknown : n'importe qui peut taper n'importe quoi dans l'adresse.
// Pour un filtre de recherche, une valeur invalide est ignorée (.catch) au lieu de provoquer une erreur.

import { z } from "zod";
import { ProductCategory } from "@/app/generated/prisma/enums";

export const PAGE_MAX = 1000;

export const rechercheCatalogueSchema = z.object({
  // Texte recherché dans le nom du produit ; vide -> pas de filtre.
  q: z
    .string()
    .trim()
    .max(100)
    .transform((texte) => (texte === "" ? undefined : texte))
    .optional()
    .catch(undefined),
  // Liste des catégories prise dans l'enum Prisma : elle suit le schéma automatiquement.
  categorie: z.enum(ProductCategory).optional().catch(undefined),
  // "abc", "0", "-3" ou "2.5" -> page 1.
  page: z.coerce.number().int().min(1).max(PAGE_MAX).catch(1),
});

export type RechercheCatalogue = z.infer<typeof rechercheCatalogueSchema>;

// Identifiant d'un produit dans l'adresse : /produits/{id} (A3, US-05).
// Invalide -> la page répond 404, jamais une erreur 500.
export const produitIdSchema = z.string().trim().min(1).max(100);
