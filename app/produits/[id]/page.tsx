// Page détail d'un produit (US-05, UC-03) : accessible sans connexion.
// Avec cacheComponents, tout ce qui lit l'adresse (params) ou la base est dans un <Suspense>.
// Produit absent, désactivé (RM-22) ou identifiant invalide (A3) -> page 404.

import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Show, SignInButton } from "@clerk/nextjs";
import { obtenirProduit } from "@/lib/services/catalogue";
import { LIBELLES_CATEGORIE, libellesPrix } from "@/lib/services/format";
import { produitIdSchema } from "@/lib/validation/catalogue";
import { FormulaireAjoutPanier } from "@/app/_composants/FormulaireAjoutPanier";
import { ImageProduit } from "@/app/_composants/ImageProduit";

/** Le produit demandé dans l'adresse, ou null si l'identifiant est invalide ou le produit introuvable. */
async function lireProduit(params: PageProps<"/produits/[id]">["params"]) {
  const id = produitIdSchema.safeParse((await params).id);
  return id.success ? obtenirProduit(id.data) : null;
}

export async function generateMetadata({ params }: PageProps<"/produits/[id]">): Promise<Metadata> {
  const produit = await lireProduit(params);
  return { title: produit ? `${produit.name} | MedoraSupply` : "Produit introuvable | MedoraSupply" };
}

export default function PageProduit({ params }: PageProps<"/produits/[id]">) {
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
      <Link href="/" className="mb-6 inline-block font-medium text-teal-800 underline">
        ← Retour au catalogue
      </Link>
      <Suspense fallback={<p className="text-zinc-600">Chargement du produit…</p>}>
        <DetailProduit params={params} />
      </Suspense>
    </main>
  );
}

async function DetailProduit({ params }: Pick<PageProps<"/produits/[id]">, "params">) {
  const produit = await lireProduit(params);
  if (!produit) notFound();

  const disponible = produit.stock > 0;
  const prix = libellesPrix(produit.priceCents); // calculé sur le serveur, à partir du prix de la base (RM-08)

  return (
    <article className="grid gap-8 md:grid-cols-2">
      {/* L'image si imageUrl existe ; sinon la catégorie (comme dans le catalogue). */}
      <ImageProduit
        nom={produit.name}
        categorie={produit.category}
        imageUrl={produit.imageUrl}
        className="h-64 rounded-lg"
        sizes="(min-width: 768px) 50vw, 100vw"
      />

      <div className="flex flex-col gap-4">
        <div>
          <p className="text-sm font-medium text-teal-800">{LIBELLES_CATEGORIE[produit.category]}</p>
          <h1 className="text-2xl font-semibold">{produit.name}</h1>
        </div>

        {/* US-05 critère 1 : prix unitaire et format de vente. A5 : prix avant et après taxes (TPS et TVQ séparées). */}
        <div>
          <p>
            <span className="text-2xl font-semibold">{prix.avantTaxes}</span>
            <span className="text-zinc-600"> avant taxes / {produit.saleFormat}</span>
          </p>
          <p className="text-zinc-700">
            <span className="font-medium">{prix.taxesIncluses} taxes incluses</span>
            <span className="text-sm text-zinc-600">
              {" "}
              (TPS 5 % : {prix.tps} · TVQ 9,975 % : {prix.tvq})
            </span>
          </p>
          <p className="text-xs text-zinc-600">
            Pour une unité. Dans le panier, les taxes sont calculées sur le sous-total de la commande.
          </p>
        </div>

        {/* Écrit en toutes lettres : la couleur seule ne suffit pas (ENF-10). */}
        <p className={disponible ? "font-medium text-teal-800" : "font-medium text-zinc-800"}>
          {disponible ? "En stock" : "Indisponible"}
        </p>

        <p className="leading-relaxed text-zinc-700">{produit.description}</p>

        <div className="rounded-lg border border-zinc-200 bg-white p-4">
          {/* Rupture de stock : rien à commander. Connecté : formulaire d'ajout. Visiteur : invitation à se connecter (RM-01). */}
          {!disponible ? (
            <p className="font-medium text-zinc-800">Ce produit est indisponible pour le moment.</p>
          ) : (
            <>
              <Show when="signed-in">
                <FormulaireAjoutPanier productId={produit.id} priceCents={produit.priceCents} stock={produit.stock} />
              </Show>
              <Show when="signed-out">
                <p className="mb-3 text-sm text-zinc-700">Connectez-vous pour ajouter ce produit à votre panier.</p>
                <SignInButton>
                  <button type="button" className="rounded-md bg-teal-700 px-4 py-2 font-medium text-white hover:bg-teal-800">
                    Se connecter pour commander
                  </button>
                </SignInButton>
              </Show>
            </>
          )}
        </div>
      </div>
    </article>
  );
}
