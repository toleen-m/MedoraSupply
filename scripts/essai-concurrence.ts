// Essai de concurrence (A4, ENF-13, RM-02, RM-21) : 20 clients commandent EN MÊME TEMPS un produit qui n'a que 3 unités.
// Résultat attendu : exactement 3 commandes créées, 17 refus « Stock insuffisant », stock final 0 (jamais négatif).
// La protection : creerCommande réserve le stock avec un updateMany dont le where contient stock >= quantité,
// puis vérifie count, dans une transaction (lib/services/commande.ts).
//
// Lancer (après le seed : le produit « Thermomètre numérique » doit exister) :
//   npm run essai:concurrence
//   (ou : npx tsx --conditions=react-server scripts/essai-concurrence.ts ; l'option est nécessaire à cause de
//    import "server-only" dans lib/prisma.ts)
// Le script modifie la base, puis la remet comme avant : il crée 20 utilisateurs de test, met le stock du produit
// à 3, et à la fin supprime ses utilisateurs, paniers et commandes, et remet le stock d'origine.

import "dotenv/config";
import { prisma } from "@/lib/prisma";
import { creerCommande } from "@/lib/services/commande";

const NOM_PRODUIT = "Thermomètre numérique";
const NB_CLIENTS = 20;
const STOCK_ESSAI = 3;

// Données fictives seulement (@example.ca).
const CLIENTS = Array.from({ length: NB_CLIENTS }, (_, i) => ({
  clerkId: `essai_concurrence_${i + 1}`,
  email: `essai.concurrence.${i + 1}@example.ca`,
  name: `Essai concurrence ${i + 1}`,
}));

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
    // Il ne reste que 3 unités ; chacun des 20 clients en a 1 dans son panier.
    await prisma.product.update({ where: { id: produit.id }, data: { stock: STOCK_ESSAI } });
    for (const id of ids) {
      await prisma.panier.create({ data: { userId: id, items: { create: { productId: produit.id, quantite: 1 } } } });
    }

    console.log(`${NB_CLIENTS} tentatives simultanées sur « ${NOM_PRODUIT} » (stock : ${STOCK_ESSAI})\n`);

    // Les 20 commandes partent en même temps. allSettled : une erreur technique n'arrête pas les autres.
    const resultats = await Promise.allSettled(ids.map((id) => creerCommande(id)));
    const stockFinal = (await prisma.product.findUniqueOrThrow({ where: { id: produit.id } })).stock;

    let ventes = 0;
    let refus = 0;
    let erreurs = 0;
    resultats.forEach((resultat, i) => {
      const client = `Client ${String(i + 1).padStart(2)}`;
      if (resultat.status === "rejected") {
        erreurs++;
        console.log(`${client} : erreur technique (${String(resultat.reason).split("\n")[0]})`);
      } else if (resultat.value.ok) {
        ventes++;
        console.log(`${client} : commande créée`);
      } else {
        refus++;
        console.log(`${client} : refusé : ${resultat.value.message}`);
      }
    });

    console.log(`\nVentes réussies : ${ventes}`);
    console.log(`Refus « Stock insuffisant » : ${refus}`);
    if (erreurs > 0) console.log(`Erreurs techniques : ${erreurs}`);
    console.log(`Stock final : ${stockFinal}`);

    // Aucune survente : ventes + stock final = stock de départ, et le stock n'est jamais négatif.
    reussi = stockFinal >= 0 && ventes + stockFinal === STOCK_ESSAI && ventes === STOCK_ESSAI;
    console.log(reussi ? "\nRÉUSSI : aucune survente." : "\nÉCHEC : résultat inattendu.");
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
