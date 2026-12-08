// Test de concurrence (ENF-13, RM-02, RM-21) : deux clients commandent EN MÊME TEMPS le dernier thermomètre.
// Résultat attendu : une seule commande réussit, l'autre reçoit « Stock insuffisant », le stock final est 0 (jamais -1).
//
// Lancer : npm run test:concurrence   (après le seed : le produit « Thermomètre numérique » doit exister)
// Le script modifie la base, puis la remet comme avant : il crée 2 utilisateurs de test, met le stock du thermomètre
// à 1, et à la fin supprime ses utilisateurs, paniers et commandes, et remet le stock d'origine.

import "dotenv/config";
import { prisma } from "@/lib/prisma";
import { creerCommande } from "@/lib/services/commande";

const NOM_PRODUIT = "Thermomètre numérique";
const CLIENTS = [
  { clerkId: "test_concurrence_1", email: "test.concurrence.1@example.ca", name: "Test concurrence 1" },
  { clerkId: "test_concurrence_2", email: "test.concurrence.2@example.ca", name: "Test concurrence 2" },
];

async function nettoyer(userIds: string[]) {
  await prisma.orderItem.deleteMany({ where: { order: { userId: { in: userIds } } } });
  await prisma.order.deleteMany({ where: { userId: { in: userIds } } });
  await prisma.user.deleteMany({ where: { id: { in: userIds } } }); // paniers et lignes supprimés en cascade
}

async function main() {
  const produit = await prisma.product.findFirst({ where: { name: NOM_PRODUIT } });
  if (!produit) throw new Error(`Produit « ${NOM_PRODUIT} » introuvable : lancer le seed d'abord.`);
  const stockOrigine = produit.stock;

  // Restes d'un essai précédent interrompu : supprimés avant de commencer.
  const anciens = await prisma.user.findMany({ where: { email: { in: CLIENTS.map((c) => c.email) } } });
  await nettoyer(anciens.map((user) => user.id));

  const users = await Promise.all(CLIENTS.map((client) => prisma.user.create({ data: client })));
  const ids = users.map((user) => user.id);

  let reussi = false;
  try {
    // Il ne reste qu'un thermomètre ; chaque client en a 1 dans son panier.
    await prisma.product.update({ where: { id: produit.id }, data: { stock: 1 } });
    for (const id of ids) {
      await prisma.panier.create({ data: { userId: id, items: { create: { productId: produit.id, quantite: 1 } } } });
    }

    // Les deux commandes partent en même temps.
    const resultats = await Promise.all(ids.map((id) => creerCommande(id)));
    const stockFinal = (await prisma.product.findUniqueOrThrow({ where: { id: produit.id } })).stock;

    resultats.forEach((resultat, i) =>
      console.log(`Client ${i + 1} :`, resultat.ok ? `commande créée (${resultat.orderId})` : `refusé : ${resultat.message}`),
    );
    console.log(`Stock final du thermomètre : ${stockFinal}`);

    const nbReussies = resultats.filter((resultat) => resultat.ok).length;
    reussi = nbReussies === 1 && stockFinal === 0;
    console.log(reussi ? "RÉUSSI : une seule commande, stock jamais négatif." : "ÉCHEC : résultat inattendu.");
  } finally {
    await nettoyer(ids);
    await prisma.product.update({ where: { id: produit.id }, data: { stock: stockOrigine } });
    console.log(`Nettoyage fait, stock remis à ${stockOrigine}.`);
    await prisma.$disconnect();
  }

  if (!reussi) process.exitCode = 1;
}

main().catch(async (erreur) => {
  console.error(erreur);
  await prisma.$disconnect();
  process.exitCode = 1;
});
