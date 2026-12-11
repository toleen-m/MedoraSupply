# MedoraSupply

Boutique en ligne de fournitures médicales destinée aux professionnels de la santé (hôpitaux, cliniques, cabinets médicaux et dentaires, centres de soins).


## Description

MedoraSupply permet aux établissements de santé de commander leurs fournitures médicales depuis un seul site :

- catalogue organisé par catégories (Protection, Désinfection, Soins et pansements, Injection, Équipement) ;
- recherche de produits, descriptions, formats de vente et stock disponible ;
- quantité libre (limitée par le stock), prix unitaire × quantité ;
- panier avec calcul du sous-total, de la TPS (5 %) et de la TVQ (9,975 %) ;
- paiement unique par commande avec **Stripe Checkout** ;
- confirmation de commande à l'écran après le paiement (le reçu par courriel est reporté à la version 2) ;
- historique des commandes et demandes de remboursement ;
- interface administrateur (produits, commandes, remboursements).

Documentation détaillée :

| Document | Contenu |
|---|---|
| [`docs/cahier-des-charges.md`](docs/cahier-des-charges.md) | Besoins, user stories (US-xx), règles métier (RM-xx), exigences non fonctionnelles (ENF-xx) |
| [`docs/classes.md`](docs/classes.md) | Diagramme de classes (Mermaid) |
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

2. Remplir les valeurs dans `.env`. Les noms des variables sont listés dans `.env.example` :

   | Variable | Description |
   |---|---|
   | `DATABASE_URL` | Chaîne de connexion PostgreSQL, commence par `postgresql://` (avec Neon : la connexion *pooled*) |
   | `DATABASE_URL_UNPOOLED` | Facultative : connexion directe de Neon, utilisée pour les migrations. Laisser vide avec une autre base PostgreSQL : `DATABASE_URL` est alors utilisée |
   | `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | Clé publique Clerk (`pk_test_…`) |
   | `CLERK_SECRET_KEY` | Clé secrète Clerk (`sk_test_…`) |
   | `NEXT_PUBLIC_APP_URL` | Adresse du site, utilisée pour les retours de Stripe (ex. `http://localhost:3000`) |
   | `STRIPE_SECRET_KEY` | Clé secrète Stripe **de test** (`sk_test_…` ; une clé `sk_live_` est refusée) |
   | `STRIPE_WEBHOOK_SECRET` | Secret de signature des webhooks (`whsec_…`), voir [Paiement](#paiement-stripe) |

   Les variables sont validées avec Zod (`lib/validation/env.ts`) : si l'une est absente ou mal formée, le serveur affiche son **nom** (jamais sa valeur).

> ⚠️ Ne jamais déposer de clé secrète dans le code ou dans Git. Aucune donnée de carte bancaire n'est enregistrée par MedoraSupply : les paiements passent par Stripe Checkout.

## Base de données

Le modèle de données est dans [`prisma/schema.prisma`](prisma/schema.prisma) et la configuration Prisma dans [`prisma.config.ts`](prisma.config.ts) (trouvée automatiquement par Prisma : aucune option `--config` n'est nécessaire).

### Modèles

| Modèle | Rôle |
|---|---|
| `User` | Utilisateur lié à Clerk, rôle `CLIENT` ou `ADMIN` |
| `Product` | Produit du catalogue (catégorie, prix, format de vente, stock, `isActive`) |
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

## Paiement (Stripe)

### Parcours d'une commande

1. Le client connecté (RM-01) confirme son panier. Le serveur recalcule les prix et les taxes depuis la base (RM-08).
2. La commande est créée au statut `PENDING` et le stock est **réservé pendant 30 minutes** (RM-21).
3. Le client est redirigé vers **Stripe Checkout**. La session dure **31 minutes** (minimum de 30 minutes exigé par Stripe, plus une marge) et la réservation est prolongée jusqu'à sa fin. Le montant envoyé à Stripe contient une ligne par produit, plus une ligne TPS et une ligne TVQ : le total est exactement `totalCents`.
4. Stripe envoie un **webhook** à `/api/webhooks/stripe`. Le serveur vérifie la signature (RM-11), le montant et la devise (`cad`), puis passe le `Payment` à `SUCCEEDED` et la commande à `PAID`.
5. Le client revient sur `/commandes/{id}` et voit la confirmation.

| Événement Stripe | Effet |
|---|---|
| `checkout.session.completed` (payé) | `Payment` → `SUCCEEDED`, `Order` → `PAID` |
| `payment_intent.succeeded` | Même effet (sans double traitement) |
| `payment_intent.payment_failed` | `Payment` → `FAILED`, la commande reste `PENDING` : le client peut réessayer avec « Payer » (US-10) |
| `checkout.session.expired` | Commande → `CANCELED`, stock rendu une seule fois |

**Idempotence (RM-13) :** chaque événement est enregistré dans `WebhookEvent` (identifiant unique) **dans la même transaction** que son traitement. Un événement reçu deux fois n'est appliqué qu'une fois.

**Réponses de la route :** `400` si la signature est absente ou invalide, `500` en cas d'erreur (Stripe renverra l'événement), `200` sinon.

### Tester en local

1. Installer [Stripe CLI](https://docs.stripe.com/stripe-cli), puis se connecter :

   ```bash
   stripe login
   ```

2. Dans un deuxième terminal, transférer les événements vers le serveur local :

   ```bash
   stripe listen --forward-to localhost:3000/api/webhooks/stripe --events checkout.session.completed,payment_intent.succeeded,payment_intent.payment_failed,checkout.session.expired
   ```

   L'option `--events` est obligatoire. La commande affiche un secret `whsec_…` : le copier dans `STRIPE_WEBHOOK_SECRET` (fichier `.env`), puis redémarrer `npm run dev`.

3. Passer une commande et payer avec une **carte de test Stripe** (date future, CVC et code postal quelconques) :

   | Carte de test | Résultat |
   |---|---|
   | `4242 4242 4242 4242` | Paiement accepté → commande `PAID` |
   | `4000 0000 0000 0002` | Paiement refusé : Stripe affiche le refus, `Payment` → `FAILED` ; de retour sur la commande, le client voit l'échec et le bouton « Payer » |

   Ce sont des numéros publics fournis par Stripe pour le mode test, pas de vraies cartes.

4. Vérifier les cas particuliers :

   ```bash
   # Idempotence : renvoyer un événement déjà reçu (la réponse indique "deja-traite")
   stripe events resend evt_…

   # Expiration : fermer une session ouverte (la commande passe à CANCELED, le stock est rendu)
   stripe checkout sessions expire cs_test_…
   ```

5. Tests automatisés : `npm test` (calculs, paiement, webhook avec de vraies signatures) et `npm run essai:concurrence` (20 clients commandent en même temps un produit qui n'a que 3 unités : exactement 3 ventes, aucune survente ; à lancer après le seed, le script remet la base comme avant).

### Limites connues

- **Sans `stripe listen`**, aucun webhook n'arrive en local : une commande déjà envoyée à Stripe reste `PENDING`, même payée, jusqu'à ce que le webhook soit reçu. Une commande `PENDING` **sans** session Stripe est annulée automatiquement à la fin de sa réservation.
- **Pas de reçu par courriel** (US-09 critère 2, RM-23) : reporté à la version 2 faute de temps. La confirmation est affichée sur la page de la commande.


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
