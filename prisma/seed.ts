import "dotenv/config";

import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient, type Product } from "@/app/generated/prisma/client";
import { calculerTaxes } from "@/lib/taxes";

const prisma = new PrismaClient({ adapter: new PrismaPg({
    connectionString: process.env.DATABASE_URL
})})


const JOUR = 24 * 60 * 60 *1000;
const dans = (jours: number) => new Date(Date.now() + jours * JOUR);

// Catalogue complet : grille tarifaire du cahier des charges (section 3.1), montants en cents (RM-09).
const PRODUITS = [
    { name: "Gants médicaux", category: "PROTECTION", priceCents: 1299, saleFormat: "Boîte de 100 gants", stock: 200,
      description: "Gants d'examen en nitrile, non poudrés, ambidextres." },
    { name: "Masques médicaux", category: "PROTECTION", priceCents: 999, saleFormat: "Boîte de 50 masques", stock: 300,
      description: "Masques de procédure à trois plis avec élastiques." },
    { name: "Blouses médicales jetables", category: "PROTECTION", priceCents: 2499, saleFormat: "Paquet de 10 blouses", stock: 80,
      description: "Blouses d'isolation jetables à manches longues et poignets élastiques." },
    { name: "Charlottes médicales", category: "PROTECTION", priceCents: 899, saleFormat: "Paquet de 100 unités", stock: 150,
      description: "Charlottes jetables en non-tissé, taille unique." },
    { name: "Couvre-chaussures jetables", category: "PROTECTION", priceCents: 1199, saleFormat: "Paquet de 100 unités", stock: 120,
      description: "Couvre-chaussures antidérapants en polypropylène." },
    { name: "Désinfectant pour les mains", category: "DESINFECTION", priceCents: 799, saleFormat: "Flacon de 500 ml", stock: 250,
      description: "Gel hydroalcoolique à 70 % d'alcool avec pompe." },
    { name: "Lingettes désinfectantes", category: "DESINFECTION", priceCents: 1499, saleFormat: "Contenant de 160 lingettes", stock: 100,
      description: "Lingettes pour surfaces et équipements médicaux." },
    { name: "Compresses alcoolisées", category: "DESINFECTION", priceCents: 749, saleFormat: "Boîte de 100 tampons", stock: 180,
      description: "Tampons imbibés d'alcool isopropylique à 70 %, emballés individuellement." },
    { name: "Bandages adhésifs", category: "SOINS_ET_PANSEMENTS", priceCents: 599, saleFormat: "Boîte de 100 bandages", stock: 220,
      description: "Pansements adhésifs en tissu, formats assortis." },
    { name: "Ruban médical", category: "SOINS_ET_PANSEMENTS", priceCents: 499, saleFormat: "Rouleau de 2,5 cm × 9 m", stock: 160,
      description: "Ruban hypoallergénique microporeux." },
    { name: "Seringues médicales", category: "INJECTION", priceCents: 1599, saleFormat: "Boîte de 100 seringues", stock: 90,
      description: "Seringues stériles de 3 ml à usage unique." },
    { name: "Aiguilles médicales", category: "INJECTION", priceCents: 1299, saleFormat: "Boîte de 100 aiguilles", stock: 90,
      description: "Aiguilles hypodermiques stériles 25G × 1 po." },
    // stock faible : sert au script de concurrence (A4) et à la démo « Rupture de stock » (RM-02)
    { name: "Thermomètre numérique", category: "EQUIPEMENT", priceCents: 1899, saleFormat: "1 thermomètre", stock: 5,
      description: "Thermomètre numérique à lecture rapide en 10 secondes." },
    // stock 0 : permet de tester l'affichage « indisponible » (US-01, critère 2)
    { name: "Stéthoscope", category: "EQUIPEMENT", priceCents: 3499, saleFormat: "1 stéthoscope", stock: 0,
      description: "Stéthoscope double pavillon pour adulte." },
    // Produit retiré du catalogue (hors grille tarifaire) : absent du catalogue, mais conservé
    // dans les anciennes commandes (RM-22).
    { name: "Visières de protection", category: "PROTECTION", priceCents: 699, saleFormat: "Paquet de 10 visières", stock: 25,
      description: "Visières faciales réutilisables en polycarbonate.", isActive: false },
] as const;

// Construit les lignes (snapshot RM-07) et les montants (RM-05, RM-06) d'une commande.
function construireCommande(lignes: { produit: Product; quantite: number }[]) {
    const items = lignes.map(({ produit, quantite }) => ({
        productId: produit.id,
        quantite,
        unitPriceCents: produit.priceCents,
        productName: produit.name,
        saleFormat: produit.saleFormat,
    }));
    const sousTotal = items.reduce((somme, l) => somme + l.unitPriceCents * l.quantite, 0);
    const { base, tps, tvq, total } = calculerTaxes(sousTotal);
    return { items, subtotalCents: base, tpsCents: tps, tvqCents: tvq, totalCents: total };
}

async function main(){
    // Enfants avant parents, pour respecter les clés étrangères (Restrict).
    await prisma.$transaction([
        prisma.webhookEvent.deleteMany(),
        prisma.refund.deleteMany(),
        prisma.payment.deleteMany(),
        prisma.orderItem.deleteMany(),
        prisma.order.deleteMany(),
        prisma.panierItem.deleteMany(),
        prisma.panier.deleteMany(),
        prisma.product.deleteMany(),
        prisma.user.deleteMany(),
    ])

    // ---------- Users ----------
    await prisma.user.create({
        data: {
            clerkId: "admin_local_toleen",
            name: "toleenAdmin",
            email: "toleenAdmin@example.ca",
            role: "ADMIN"
        }
    })

    const unaizaUser = await prisma.user.create({
        data: {
            clerkId: "user_local_unaiza",
            name: "unaiza",
            email: "unaiza@example.ca",
            role: "CLIENT"
        }
    })
    const leaUser = await prisma.user.create({
        data: {clerkId:"user_local_lea", name: "lea", email: "lea.tremblay@example.ca"}
    })

    // ---------- Products ----------
    const produits = await prisma.product.createManyAndReturn({ data: [...PRODUITS] });
    const produit = (name: string) => {
        const p = produits.find((x) => x.name === name);
        if (!p) throw new Error(`Produit introuvable dans le seed : ${name}`);
        return p;
    };

    // ---------- Panier + PanierItem (2) ----------
    await prisma.panier.create({
        data: {
            userId: unaizaUser.id,
            items: { create: { productId: produit("Désinfectant pour les mains").id, quantite: 4 } },
        },
    });
    await prisma.panier.create({
        data: {
            userId: leaUser.id,
            items: { create: { productId: produit("Seringues médicales").id, quantite: 2 } },
        },
    });

    // ---------- Order 1 : PAID (paiement réussi, reçu envoyé) ----------
    const c1 = construireCommande([
        { produit: produit("Gants médicaux"), quantite: 2 },
        { produit: produit("Masques médicaux"), quantite: 3 },
    ]);
    
    // Commande, lignes et paiement : tout ou rien.
    const commandePayee = await prisma.$transaction(async (tx) => {
        const order = await tx.order.create({
            data: {
                userId: unaizaUser.id,
                status: "PAID",
                subtotalCents: c1.subtotalCents,
                tpsCents: c1.tpsCents,
                tvqCents: c1.tvqCents,
                totalCents: c1.totalCents,
                receiptSentAt: dans(-5),
                createdAt: dans(-5),
            },
        });
        await tx.orderItem.createMany({
            data: c1.items.map((item) => ({ ...item, orderId: order.id })),
        });
        await tx.payment.create({
            data: {
                orderId: order.id,
                status: "SUCCEEDED",
                amountCents: c1.totalCents,
                stripeSessionId: "cs_test_seed_001",
                stripePaymentIntentId: "pi_test_seed_001",
            },
        });
        return order;
    });

    // ---------- Order 2 : PENDING (paiement refusé, client peut réessayer — US-10) ----------
    const c2 = construireCommande([
        { produit: produit("Thermomètre numérique"), quantite: 1 },
        { produit: produit("Ruban médical"), quantite: 5 },
    ]);
    await prisma.$transaction(async (tx) => {
        const order = await tx.order.create({
            data: {
                userId: leaUser.id,
                status: "PENDING",
                subtotalCents: c2.subtotalCents,
                tpsCents: c2.tpsCents,
                tvqCents: c2.tvqCents,
                totalCents: c2.totalCents,
                createdAt: dans(-1),
            },
        });
        await tx.orderItem.createMany({
            data: c2.items.map((item) => ({ ...item, orderId: order.id })),
        });
        await tx.payment.create({
            data: {
                orderId: order.id,
                status: "FAILED",
                amountCents: c2.totalCents,
                stripeSessionId: "cs_test_seed_002",
                stripePaymentIntentId: "pi_test_seed_002",
            },
        });
    });

    // ---------- Order 3 : CANCELED (commande annulée, contient le produit désactivé — RM-22) ----------
    const c3 = construireCommande([
        { produit: produit("Visières de protection"), quantite: 2 },
        { produit: produit("Bandages adhésifs"), quantite: 1 },
    ]);
    await prisma.$transaction(async (tx) => {
        const order = await tx.order.create({
            data: {
                userId: unaizaUser.id,
                status: "CANCELED",
                subtotalCents: c3.subtotalCents,
                tpsCents: c3.tpsCents,
                tvqCents: c3.tvqCents,
                totalCents: c3.totalCents,
                createdAt: dans(-10),
            },
        });
        await tx.orderItem.createMany({
            data: c3.items.map((item) => ({ ...item, orderId: order.id })),
        });
    });

    // ---------- Refund (2) : uniquement sur une commande payée (RM-17) ----------
    await prisma.refund.create({
        data: {
            orderId: commandePayee.id,
            amountCents: c1.totalCents,
            status: "REJECTED",
            raison: "Commande passée par erreur.",
            createdAt: dans(-4),
        },
    });
    await prisma.refund.create({
        data: {
            orderId: commandePayee.id,
            amountCents: c1.totalCents,
            status: "REQUESTED",
            raison: "Boîte de gants reçue endommagée.",
            createdAt: dans(-2),
        },
    });

    // ---------- WebhookEvent (2) : événements déjà traités (RM-13) ----------
    await prisma.webhookEvent.createMany({
        data: [
            { stripeEventId: "evt_test_seed_001", type: "checkout.session.completed", receivedAt: dans(-5) },
            { stripeEventId: "evt_test_seed_002", type: "payment_intent.payment_failed", receivedAt: dans(-1) },
        ],
    });

    const compte = {
        utilisateurs: await prisma.user.count(),
        produits: await prisma.product.count(),
        produitsActifs: await prisma.product.count({ where: { isActive: true } }),
        paniers: await prisma.panier.count(),
        commandes: await prisma.order.count(),
        paiements: await prisma.payment.count(),
        remboursements: await prisma.refund.count(),
        webhooks: await prisma.webhookEvent.count(),
    };
    console.log("Seed terminé :", compte);
}

main()
    .catch((erreur) => {
        console.error(erreur);
        process.exitCode = 1;
    })
    .finally(() => prisma.$disconnect());
