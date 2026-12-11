// Ajouter une fourniture médicale (US-14, RM-15) : réservée à l'administrateur.
// proxy.ts exige une connexion ; exigerAdmin() vérifie le rôle sur le serveur (ENF-03) : un client reçoit une 404.
// Avec cacheComponents, la lecture de la session est dans un <Suspense>.

import Link from "next/link";
import { Suspense } from "react";
import { exigerAdmin } from "@/lib/acces";
import { FormulaireProduit } from "./_composants/FormulaireProduit";

export const metadata = { title: "Ajouter une fourniture | Administration | MedoraSupply" };

export default function PageNouveauProduit() {
  return (
    <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-8">
      <Link href="/" className="mb-6 inline-block font-medium text-teal-800 underline">
        ← Retour au catalogue
      </Link>
      <h1 className="mb-6 text-2xl font-semibold">Ajouter une fourniture médicale</h1>
      <Suspense fallback={<p className="text-zinc-600">Chargement…</p>}>
        <ContenuAdmin />
      </Suspense>
    </main>
  );
}

async function ContenuAdmin() {
  await exigerAdmin();
  return <FormulaireProduit />;
}
