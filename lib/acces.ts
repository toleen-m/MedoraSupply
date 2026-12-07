// Contrôle d'accès (RM-01, RM-14, A7, ENF-03).
// Clerk dit QUI est connecté (son identifiant Clerk). Nos tables (Panier, Order) utilisent NOTRE User.id,
// et le rôle (CLIENT / ADMIN) est dans NOTRE base : ce fichier fait le lien entre les deux.
// À appeler côté serveur seulement (pages, Server Actions, Route Handlers).

import { auth, currentUser } from "@clerk/nextjs/server";
import { notFound } from "next/navigation";
import { Prisma, type User } from "@/app/generated/prisma/client";
import { prisma } from "@/lib/prisma";

/**
 * L'utilisateur connecté dans NOTRE base, ou null s'il n'est pas connecté.
 * À la première connexion, le User est créé (rôle CLIENT) ; si un User du seed a le même courriel
 * (vérifié par Clerk), on le relie au compte Clerk et il garde son rôle (ex. l'administrateur de test).
 */
export async function utilisateurCourant(): Promise<User | null> {
  const { userId: clerkId } = await auth();
  if (!clerkId) return null;

  const existant = await prisma.user.findUnique({ where: { clerkId } });
  if (existant) return existant.deletedAt ? null : existant; // compte anonymisé (Loi 25) : plus d'accès

  // Première connexion : on lit le courriel et le nom chez Clerk.
  const clerkUser = await currentUser();
  const courriel = clerkUser?.primaryEmailAddress;
  // Seulement un courriel vérifié : sinon, n'importe qui pourrait prendre le compte d'un autre.
  if (!clerkUser || !courriel || courriel.verification?.status !== "verified") return null;

  const email = courriel.emailAddress.toLowerCase();
  const name = [clerkUser.firstName, clerkUser.lastName].filter(Boolean).join(" ") || email;

  try {
    return await prisma.user.upsert({
      where: { email },
      update: { clerkId }, // compte du seed : on le relie, son rôle ne change pas
      create: { clerkId, email, name, role: "CLIENT" },
    });
  } catch (erreur) {
    // Deux requêtes simultanées à la première connexion : l'autre a déjà créé le User.
    if (erreur instanceof Prisma.PrismaClientKnownRequestError && erreur.code === "P2002") {
      return prisma.user.findUnique({ where: { clerkId } });
    }
    throw erreur;
  }
}

/** L'utilisateur connecté ; sinon, redirection vers la page de connexion (RM-01). */
export async function exigerUtilisateur(): Promise<User> {
  const user = await utilisateurCourant();
  if (user) return user;

  const { userId, redirectToSignIn } = await auth();
  if (!userId) return redirectToSignIn();
  // Connecté chez Clerk, mais sans compte utilisable (courriel non vérifié ou compte supprimé).
  notFound();
}

/** L'administrateur connecté ; un client reçoit une page 404 (A7 : vérifié sur le serveur, pas seulement caché). */
export async function exigerAdmin(): Promise<User> {
  const user = await exigerUtilisateur();
  if (user.role !== "ADMIN") notFound();
  return user;
}
