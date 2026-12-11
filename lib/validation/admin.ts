// Filtre de la liste des commandes admin : /admin/commandes?statut=PAID (US-15, A3).
// Les paramètres d'adresse peuvent contenir n'importe quoi : une valeur inconnue (ex. « PIZZA ») est ignorée
// et la liste affiche toutes les commandes, jamais une erreur 500.

import { z } from "zod";
import { OrderStatus, ProductCategory } from "@/app/generated/prisma/enums";

export const filtreCommandesAdminSchema = z.object({
  statut: z.enum(OrderStatus).optional().catch(undefined),
});

// ---------- Ajout d'une fourniture (US-14, RM-15) ----------
// Formulaire /admin/produits/nouveau : tout arrive en texte (FormData). On n'écrit dans la base que le résultat
// validé (resultat.data), jamais le formulaire reçu (pas d'assignation de masse, A3).


/** Prix maximal d'une unité de vente : 100 000 $. */
export const PRIX_MAX_CENTS = 10_000_000;
/** Stock initial maximal. */
export const STOCK_MAX = 1_000_000;

// Montant en dollars : « 12 », « 12,9 », « 12,99 » ou « 12.99 » ; au plus 2 décimales, sans signe.
const PRIX_REGEX = /^(\d{1,6})(?:[.,](\d{1,2}))?$/;

/**
 * « 12,99 » -> 1299 cents, par le texte : aucun nombre à virgule n'est utilisé (RM-09, A3).
 * Retourne null si le texte n'est pas un montant valide.
 */
export function dollarsEnCents(texte: string): number | null {
  const correspondance = PRIX_REGEX.exec(texte.trim());
  if (!correspondance) return null;
  const dollars = Number.parseInt(correspondance[1], 10);
  const cents = Number.parseInt((correspondance[2] ?? "0").padEnd(2, "0"), 10); // « 9 » -> 90 cents
  return dollars * 100 + cents;
}

// Image du produit : un fichier du dossier public/produits/ (ex. /produits/gants-medicaux.jpg). Facultative.
const IMAGE_REGEX = /^\/produits\/[a-z0-9-]+\.(?:jpg|jpeg|png|webp)$/;

const texte = (champ: string, min: number, max: number) =>
  z
    .string({ error: `${champ} est obligatoire.` })
    .trim()
    .min(min, `${champ} doit contenir au moins ${min} caractères.`)
    .max(max, `${champ} ne peut pas dépasser ${max} caractères.`);

export const nouveauProduitSchema = z.strictObject(
  {
    name: texte("Le nom", 2, 100),
    description: texte("La description", 10, 1000),
    category: z.enum(ProductCategory, { error: "Choisissez une catégorie." }),
    prix: z
      .string({ error: "Le prix est obligatoire." })
      .trim()
      .min(1, "Le prix est obligatoire.")
      .transform((valeur, ctx) => {
        const cents = dollarsEnCents(valeur);
        if (cents === null) {
          ctx.addIssue({ code: "custom", message: "Prix invalide : écrivez un montant comme 12,99 (au plus 2 décimales)." });
          return z.NEVER;
        }
        return cents;
      })
      .refine((cents) => cents > 0, "Le prix doit être plus grand que 0 $.")
      .refine((cents) => cents <= PRIX_MAX_CENTS, "Le prix ne peut pas dépasser 100 000 $."),
    saleFormat: texte("Le format de vente", 2, 100),
    stock: z
      .string({ error: "Le stock est obligatoire." })
      .trim()
      .regex(/^\d{1,7}$/, "Le stock doit être un nombre entier, 0 ou plus.")
      .transform((valeur) => Number.parseInt(valeur, 10)) // que des chiffres : conversion exacte
      .refine((stock) => stock <= STOCK_MAX, "Le stock ne peut pas dépasser 1 000 000."),
    imageUrl: z
      .string()
      .trim()
      .max(200, "L'adresse de l'image ne peut pas dépasser 200 caractères.")
      .refine(
        (valeur) => valeur === "" || IMAGE_REGEX.test(valeur),
        "Image invalide : écrivez /produits/nom-du-fichier.jpg (fichier .jpg, .png ou .webp placé dans public/produits/).",
      )
      .transform((valeur) => (valeur === "" ? null : valeur))
      .optional(),
  },
  { error: "Champ inattendu dans le formulaire." },
);

export type ChampProduit = keyof z.input<typeof nouveauProduitSchema>;
