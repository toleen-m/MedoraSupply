# MedoraSupply

Boutique en ligne de fournitures médicales destinée aux professionnels de la santé (hôpitaux, cliniques, cabinets médicaux et dentaires, centres de soins).


## Description

MedoraSupply permet aux établissements de santé de commander leurs fournitures médicales depuis un seul site :

- catalogue organisé par catégories (Protection, Désinfection, Soins et pansements, Équipement) ;
- recherche de produits, descriptions, formats de vente et stock disponible ;
- prix de gros selon la quantité commandée ;
- panier avec calcul du sous-total, de la TPS (5 %) et de la TVQ (9,975 %) ;
- paiement unique par commande avec **Stripe Checkout** ;
- confirmation de commande et reçu par courriel ;
- historique des commandes et demandes de remboursement ;
- interface administrateur (produits, commandes, remboursements).

Documentation détaillée :

| Document | Contenu |
|---|---|
| [`docs/cahier-des-charges.md`](docs/cahier-des-charges.md) | Besoins, user stories (US-xx), règles métier (RM-xx), exigences non fonctionnelles (ENF-xx) |
| [`docs/diagramme-de-classe.png`](docs/diagramme-de-classe.png) | Diagramme de classes |
| [`docs/cas-d-utilisation.png`](docs/cas-d-utilisation.png) | Diagramme de cas d'utilisation |
| `docs/diagramme-de-sequence-10.x.png` | Diagrammes de séquence (achat, remboursement) |
| [`docs/journal-ia.md`](docs/journal-ia.md) | Journal d'utilisation de l'IA |

## Technologies

| Rôle | Technologie |
|---|---|
| Framework | [Next.js](https://nextjs.org) 16 (App Router) + React 19 |
| Langage | TypeScript (mode strict) |
| Style | Tailwind CSS 4 |
| ORM | [Prisma](https://www.prisma.io) 7 |
| Base de données | PostgreSQL hébergé sur [Neon](https://neon.tech) |
| Authentification | [Clerk](https://clerk.com) |
| Paiement | [Stripe](https://stripe.com) Checkout + webhooks |
| Validation | Zod |
| Tests | Vitest |

> Clerk, Stripe, Zod et Vitest sont prévus dans la planification (cahier des charges, §12) et seront ajoutés au fil des laboratoires.

## Prérequis

- Node.js 20 ou plus récent
- npm
- Un compte Neon (ou une base PostgreSQL)
- Un compte Clerk et un compte Stripe (mode test) pour les fonctionnalités d'authentification et de paiement

## Installation

```bash
git clone https://github.com/toleen-m/MedoraSupply.git
cd medorasupply
npm install
```

## Configuration de l'environnement

Les variables d'environnement sont définies dans un fichier `.env` à la racine du projet. Ce fichier **n'est jamais déposé dans Git** (voir `.gitignore`).

1. Copier le modèle :

   ```bash
   cp .env.example .env
   ```

2. Remplir les valeurs dans `.env`. Les noms des variables sont listés dans `.env.example`. La variable principale est :

   | Variable | Description |
   |---|---|
   | `DATABASE_URL` | Chaîne de connexion PostgreSQL (Neon), utilisée par `prisma7.config.ts` |

   Les clés Clerk et Stripe (clé secrète, clé publique, secret du webhook) seront ajoutées à `.env.example` lors de leur intégration.

> ⚠️ Ne jamais déposer de clé secrète dans le code ou dans Git. Aucune donnée de carte bancaire n'est enregistrée par MedoraSupply : les paiements passent par Stripe Checkout.

## Base de données

Le modèle de données est dans [`prisma/schema.prisma`](prisma/schema.prisma) et la configuration Prisma dans [`prisma7.config.ts`](prisma7.config.ts).

### Modèles

| Modèle | Rôle |
|---|---|
| `User` | Utilisateur lié à Clerk, rôle `CLIENT` ou `ADMIN` |
| `Product` | Produit du catalogue (catégorie, prix, format de vente, stock, `isActive`) |
| `ProductPriceTier` | Prix unitaire selon une plage de quantités (prix de gros) |
| `ProductQuantityOption` | Quantités permises à l'achat (ex. 1, 2, 5, 10, 20) |
| `Panier` / `PanierItem` | Panier du client (un panier par utilisateur) |
| `Order` / `OrderItem` | Commande et lignes de commande (copie du nom, du prix et du format au moment de l'achat) |
| `Payment` | Tentatives de paiement Stripe pour une commande |
| `Refund` | Demandes de remboursement |
| `WebhookEvent` | Événements Stripe déjà traités (idempotence) |

### Choix importants

- Tous les montants sont en **cents** (`Int`) : jamais de `Float` ni de `Decimal`.
- Tous les statuts sont des `enum` Prisma (`OrderStatus`, `PaymentStatus`, `RefundStatus`, …).
- Les prix et les taxes sont **toujours recalculés côté serveur**.
- Une commande passe à `PAID` uniquement après un webhook Stripe signé et non déjà traité.
- Un produit est désactivé (`isActive = false`) plutôt que supprimé, pour conserver l'historique des commandes.

### Commandes Prisma

```bash
# Vérifier le schéma (après toute modification de schema.prisma)
npx prisma validate

# Appliquer les migrations sur la base de développement
npx prisma migrate dev --name <nom>

# Générer le client Prisma (dans app/generated/prisma)
npx prisma generate

# Explorer les données
npx prisma studio
```

> Ne jamais lancer `prisma migrate reset` sans l'accord de l'équipe : cette commande efface toutes les données.

## Lancer le projet

```bash
npm run dev     # serveur de développement : http://localhost:3000
npm run lint    # vérification ESLint
npm run build   # build de production
npm run start   # lancer le build de production
```

`npm run lint` et `npm run build` doivent passer avant chaque commit.

## Structure du projet

```
app/              Pages, Route Handlers (app/api/.../route.ts) et Server Actions (app/actions/)
lib/              Logique métier pure et testée (prix, taxes, accès)
prisma/           Schéma Prisma et migrations
docs/             Cahier des charges, diagrammes, journal IA
public/           Fichiers statiques
```

## Convention de commit

```
type : US-xx description
```

Types : `feat`, `update`, `docs`, `chore`, `test`, `fix`.
Exemple : `feat : US-06 ajout d'un produit au panier`

## Équipe

| Membre | Rôle |
|---|---|
| Toleen Msabeh | Back-end et paiements (Prisma, commandes, prix et taxes, Stripe, webhooks, remboursements) |
| Unaiza Bhatti | Front-end et catalogue (interfaces Next.js, authentification, catalogue, panier, admin) |
