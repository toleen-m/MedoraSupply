// Image d'un produit (catalogue et fiche) : l'image de public/produits/ si imageUrl existe,
// sinon une zone neutre avec la catégorie.

import Image from "next/image";
import type { ProductCategory } from "@/app/generated/prisma/enums";
import { LIBELLES_CATEGORIE } from "@/lib/services/format";

type Props = {
  nom: string;
  categorie: ProductCategory;
  imageUrl: string | null;
  /** Classes de hauteur et d'arrondi de la zone (ex. "h-32 rounded-md"). */
  className: string;
  sizes: string;
};

export function ImageProduit({ nom, categorie, imageUrl, className, sizes }: Props) {
  if (!imageUrl) {
    return (
      <div className={`flex items-center justify-center bg-zinc-100 text-sm text-zinc-600 ${className}`}>
        {LIBELLES_CATEGORIE[categorie]}
      </div>
    );
  }
  return (
    <div className={`relative overflow-hidden bg-zinc-100 ${className}`}>
      <Image src={imageUrl} alt={nom} fill sizes={sizes} className="object-contain" />
    </div>
  );
}
