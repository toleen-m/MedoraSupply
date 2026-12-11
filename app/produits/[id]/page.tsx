
// Page détail d'un produit (US-05, UC-03) : accessible sans connexion.
// Avec cacheComponents, tout ce qui lit l'adresse (params) ou la base est dans un <Suspense>.
// Produit absent, désactivé (RM-22) ou identifiant invalide (A3) -> page 404.

import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Show, SignInButton } from "@clerk/nextjs";
import { obtenirProduit } from "@/lib/services/catalogue";
import { formaterMontant, LIBELLES_CATEGORIE } from "@/lib/services/format";
import { produitIdSchema } from "@/lib/validation/catalogue";
import { FormulaireAjoutPanier } from "@/app/_composants/FormulaireAjoutPanier";

/** Le produit demandé dans l'adresse, ou null si l'identifiant est invalide ou le produit introuvable. */
async function lireProduit(params: PageProps<"/produits/[id]">["params"]) {
  const id = produitIdSchema.safeParse((await params).id);
  return id.success ? obtenirProduit(id.data) : null;
}

export async function generateMetadata({ params }: PageProps<"/produits/[id]">): Promise<Metadata> {
  const produit = await lireProduit(params);
  return {
    title: produit
      ? `${produit.name} | MedoraSupply`
      : "Produit introuvable | MedoraSupply",
  };
}

export default function PageProduit({ params }: PageProps<"/produits/[id]">) {
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6 sm:py-12">
      <Link
        href="/"
        className="mb-8 inline-flex items-center gap-2 rounded-lg text-sm font-semibold text-teal-800 transition-colors hover:text-teal-600 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-700"
      >
        <span aria-hidden="true">←</span>
        Retour au catalogue
      </Link>

      <Suspense
        fallback={
          <p className="rounded-xl border border-zinc-200 bg-white p-6 text-sm text-zinc-600">
            Chargement du produit…
          </p>
        }
      >
        <DetailProduit params={params} />
      </Suspense>
    </main>
  );
}

async function DetailProduit({ params }: Pick<PageProps<"/produits/[id]">, "params">) {
  const produit = await lireProduit(params);
  if (!produit) notFound();

  const disponible = produit.stock > 0;

  return (
    <article className="grid gap-8 md:grid-cols-2 md:gap-12">
      {/* Zone neutre en attendant les images du produit. */}
      <div className="relative flex min-h-72 items-center justify-center overflow-hidden rounded-2xl border border-teal-100 bg-gradient-to-br from-teal-50 via-zinc-50 to-teal-100/70 p-8 shadow-sm">
        <div className="flex size-32 items-center justify-center rounded-3xl border border-white bg-white/80 shadow-sm">
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.3"
            className="size-16 text-teal-700"
          >
            <path d="M6 4h12a2 2 0 0 1 2 2v14H4V6a2 2 0 0 1 2-2Z" />
            <path d="M9 4V2h6v2M8 10h8M8 14h8M8 18h5" />
          </svg>
        </div>

        <span className="absolute left-5 top-5 rounded-full border border-teal-100 bg-white/90 px-4 py-1.5 text-xs font-semibold text-teal-800 shadow-sm">
          {LIBELLES_CATEGORIE[produit.category]}
        </span>
      </div>

      <div className="flex flex-col gap-6">
        <div>
          <p className="mb-3 text-sm font-semibold uppercase tracking-wider text-teal-700">
            {LIBELLES_CATEGORIE[produit.category]}
          </p>

          <h1 className="text-3xl font-bold leading-tight tracking-tight text-zinc-900 sm:text-4xl">
            {produit.name}
          </h1>
        </div>

        {/* Prix unitaire et format de vente (US-05, critère 1). */}
        <div className="border-b border-zinc-200 pb-6">
          <p className="text-3xl font-bold tracking-tight text-teal-800">
            {formaterMontant(produit.priceCents)}
          </p>
          <p className="mt-1 text-sm text-zinc-500">
            Par {produit.saleFormat}
          </p>
        </div>

        {/* Disponibilité indiquée en toutes lettres. */}
        <div className="flex items-center gap-2">
          <span
            className={`size-2.5 rounded-full ${disponible ? "bg-teal-600" : "bg-zinc-400"}`}
            aria-hidden="true"
          />
          <p className={`text-sm font-semibold ${disponible ? "text-teal-800" : "text-zinc-600"}`}>
            {disponible ? "En stock" : "Indisponible"}
          </p>
        </div>

        <div>
          <h2 className="mb-2 text-sm font-semibold text-zinc-900">
            Description
          </h2>
          <p className="text-sm leading-7 text-zinc-600">
            {produit.description}
          </p>
        </div>

        {/* Zone de commande : rupture de stock, utilisateur connecté ou visiteur. */}
        <div className="mt-auto rounded-2xl border border-teal-100 bg-white p-5 shadow-sm sm:p-6">
          {!disponible ? (
            <div>
              <p className="font-semibold text-zinc-800">
                Ce produit est indisponible pour le moment.
              </p>
              <p className="mt-1 text-sm text-zinc-500">
                Vous ne pouvez pas ajouter ce produit à votre panier actuellement.
              </p>
            </div>
          ) : (
            <>
              <Show when="signed-in">
                <FormulaireAjoutPanier
                  productId={produit.id}
                  priceCents={produit.priceCents}
                  stock={produit.stock}
                />
              </Show>

              <Show when="signed-out">
                <p className="mb-4 text-sm leading-relaxed text-zinc-600">
                  Connectez-vous à votre compte pour ajouter ce produit à votre panier et passer commande.
                </p>

                <SignInButton>
                  <button
                    type="button"
                    className="w-full rounded-xl bg-teal-700 px-5 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-teal-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
                  >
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
