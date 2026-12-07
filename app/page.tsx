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
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
      <h1 className="mb-6 text-2xl font-semibold">Catalogue des fournitures médicales</h1>
      <Suspense fallback={<SqueletteCatalogue />}>
        <Catalogue searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function Catalogue({ searchParams }: Pick<PageProps<"/">, "searchParams">) {
  // Paramètres d'adresse validés avant usage (A3) : une valeur invalide est ignorée, jamais d'erreur 500.
  const recherche = rechercheCatalogueSchema.parse(await searchParams);

  return (
    <>
      <BarreRecherche q={recherche.q} categorie={recherche.categorie} />
      {/* La clé change à chaque recherche : le squelette réapparaît pendant le chargement. */}
      <Suspense key={JSON.stringify(recherche)} fallback={<SqueletteCatalogue />}>
        <GrilleProduits recherche={recherche} />
      </Suspense>
    </>
  );
}
