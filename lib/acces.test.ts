import { beforeEach, describe, expect, it, vi } from "vitest";

// Imitations : Clerk, Prisma et notFound() sont remplacés pour tester chaque cas sans base ni compte réel.
const clerk = vi.hoisted(() => ({
  auth: vi.fn(),
  currentUser: vi.fn(),
}));
const db = vi.hoisted(() => ({
  user: { findUnique: vi.fn(), upsert: vi.fn() },
}));

vi.mock("@clerk/nextjs/server", () => clerk);
vi.mock("@/lib/prisma", () => ({ prisma: db }));
vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("NOT_FOUND");
  },
}));

import { exigerAdmin, exigerUtilisateur, utilisateurCourant } from "./acces";

const client = { id: "u1", clerkId: "clerk_1", email: "client@ex.ca", role: "CLIENT", deletedAt: null };
const admin = { ...client, id: "u2", role: "ADMIN" };

function connecte(clerkId: string | null) {
  clerk.auth.mockResolvedValue({ userId: clerkId, redirectToSignIn: () => "REDIRECTION_CONNEXION" });
}

function profilClerk(email: string, statut: string) {
  clerk.currentUser.mockResolvedValue({
    firstName: "Marie",
    lastName: "Tremblay",
    primaryEmailAddress: { emailAddress: email, verification: { status: statut } },
  });
}

beforeEach(() => vi.resetAllMocks());

describe("utilisateurCourant", () => {
  it("pas connecté -> null, sans lire la base", async () => {
    connecte(null);
    expect(await utilisateurCourant()).toBeNull();
    expect(db.user.findUnique).not.toHaveBeenCalled();
  });

  it("déjà dans notre base -> retourné tel quel", async () => {
    connecte("clerk_1");
    db.user.findUnique.mockResolvedValue(client);
    expect(await utilisateurCourant()).toEqual(client);
    expect(db.user.upsert).not.toHaveBeenCalled();
  });

  it("compte anonymisé (deletedAt) -> null", async () => {
    connecte("clerk_1");
    db.user.findUnique.mockResolvedValue({ ...client, deletedAt: new Date() });
    expect(await utilisateurCourant()).toBeNull();
  });

  it("première connexion, courriel vérifié -> créé en CLIENT, ou relié au compte du seed par courriel", async () => {
    connecte("clerk_9");
    db.user.findUnique.mockResolvedValue(null);
    profilClerk("Marie@Ex.ca", "verified");
    db.user.upsert.mockResolvedValue(client);

    await utilisateurCourant();

    expect(db.user.upsert).toHaveBeenCalledWith({
      where: { email: "marie@ex.ca" },
      update: { clerkId: "clerk_9" }, // le rôle d'un compte du seed n'est pas modifié
      create: { clerkId: "clerk_9", email: "marie@ex.ca", name: "Marie Tremblay", role: "CLIENT" },
    });
  });

  it("première connexion, courriel NON vérifié -> null, rien n'est créé", async () => {
    connecte("clerk_9");
    db.user.findUnique.mockResolvedValue(null);
    profilClerk("admin@ex.ca", "unverified");
    expect(await utilisateurCourant()).toBeNull();
    expect(db.user.upsert).not.toHaveBeenCalled();
  });
});

describe("exigerUtilisateur et exigerAdmin", () => {
  it("pas connecté -> redirection vers la connexion", async () => {
    connecte(null);
    expect(await exigerUtilisateur()).toBe("REDIRECTION_CONNEXION");
  });

  it("client connecté -> exigerAdmin refuse (404)", async () => {
    connecte("clerk_1");
    db.user.findUnique.mockResolvedValue(client);
    await expect(exigerAdmin()).rejects.toThrow("NOT_FOUND");
  });

  it("administrateur connecté -> exigerAdmin le retourne", async () => {
    connecte("clerk_1");
    db.user.findUnique.mockResolvedValue(admin);
    expect(await exigerAdmin()).toEqual(admin);
  });
});
