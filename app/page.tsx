// Page Catalogue (US-01, US-02, A5) : composant serveur, accessible sans connexion (visiteur, UC-01).
// Avec cacheComponents (next.config.ts), le titre est préparé à l'avance ; tout ce qui lit l'adresse
// (searchParams) ou la base doit être dans un <Suspense>.
// Les boutons de connexion (Clerk) sont maintenant dans l'en-tête commun (app/_composants/EnTete.tsx).

import { Suspense } from "react";
import { rechercheCatalogueSchema } from "@/lib/validation/catalogue";
import { BarreRecherche } from "./_composants/BarreRecherche";
import { GrilleProduits } from "./_composants/GrilleProduits";
import { SqueletteCatalogue } from "./_composants/SqueletteCatalogue";

export default function PageCatalogue({ searchParams }: PageProps<"/">) {
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6 sm:py-14">
      <section className="mb-9">
        <p className="mb-3 text-sm font-semibold uppercase tracking-widest text-teal-700">
          MedoraSupply · Fournitures médicales
        </p>

        <h1 className="text-3xl font-bold tracking-tight text-zinc-900 sm:text-4xl">
          Catalogue des fournitures médicales
        </h1>

        <p className="mt-3 max-w-2xl text-base leading-relaxed text-zinc-600">
          Découvrez notre sélection de fournitures médicales destinées aux professionnels de la santé.
        </p>
      </section>

      <Suspense fallback={<SqueletteCatalogue />}>
        <Catalogue searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function Catalogue({ searchParams }: Pick<PageProps<"/">, "searchParams">) {
  // Paramètres d'adresse validés avant usage (A3).
  const recherche = rechercheCatalogueSchema.parse(await searchParams);

  return (
    <>
      <BarreRecherche q={recherche.q} categorie={recherche.categorie} />

      {/* Le squelette réapparaît lorsque les paramètres de recherche changent. */}
      <Suspense key={JSON.stringify(recherche)} fallback={<SqueletteCatalogue />}>
        <GrilleProduits recherche={recherche} />
      </Suspense>
    </>
  );
}
