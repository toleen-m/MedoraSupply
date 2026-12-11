# MedoraSupply

Boutique en ligne de fournitures médicales destinée aux professionnels de la santé (hôpitaux, cliniques, cabinets médicaux et dentaires, centres de soins).

## Description

MedoraSupply permet aux établissements de santé de commander leurs fournitures médicales depuis un seul site :

- catalogue organisé par catégories (Protection, Désinfection, Soins et pansements, Injection, Équipement) ;
- recherche de produits, descriptions, formats de vente et stock disponible ;
- quantité libre (limitée par le stock), prix unitaire × quantité ;
- panier enregistré en base, avec calcul du sous-total, de la TPS (5 %) et de la TVQ (9,975 %) ;
- paiement unique par commande avec **Stripe Checkout** (mode test) ;
- confirmation de commande à l'écran après le paiement (le reçu par courriel est reporté à la version 2) ;
- historique des commandes du client ;
- interface administrateur : liste et détail des commandes, annulation d'une commande en attente ; sur l'accueil, stock disponible, unités réservées et vendues de chaque fourniture, et ajout d'une fourniture (`/admin/produits/nouveau`).

Documentation détaillée :

| Document | Contenu |
|---|---|
| [`docs/cahier-des-charges.md`](docs/cahier-des-charges.md) | Besoins, user stories (US-xx), règles métier (RM-xx), exigences non fonctionnelles (ENF-xx) |
| [`docs/classes.md`](docs/classes.md) | Diagramme de classes (Mermaid) |
| [`docs/cas-d-utilisation.png`](docs/cas-d-utilisation.png) | Diagramme de cas d'utilisation |
| `docs/diagramme-de-sequence-10.x.png` | Diagrammes de séquence (achat, remboursement) |
| [`docs/captures/`](docs/captures/) | Captures d'écran (voir [Captures](#captures-décran)) |
| [`docs/journal-ia.md`](docs/journal-ia.md) | Journal d'utilisation de l'IA |

## Technologies

| Rôle | Technologie |
|---|---|
| Framework | [Next.js](https://nextjs.org) 16 (App Router) + React 19 |
| Langage | TypeScript (mode strict) |
| Style | Tailwind CSS 4 |
| ORM | [Prisma](https://www.prisma.io) 7 |
| Base de données | PostgreSQL (hébergé sur [Neon](https://neon.tech) pour l'équipe) |
| Authentification | [Clerk](https://clerk.com) |
| Paiement | [Stripe](https://stripe.com) Checkout + webhooks |
| Validation | Zod |
| Tests | Vitest |

## Prérequis

- Node.js 20 ou plus récent, et npm
- Une base PostgreSQL vide (Neon ou locale)
- Une application **Clerk** en mode développement (clés `pk_test_` / `sk_test_`)
- Un compte **Stripe** en mode test (clé `sk_test_`)
- [Stripe CLI](https://docs.stripe.com/stripe-cli), pour recevoir les webhooks en local

## Installation

Les commandes, dans l'ordre, de `git clone` à `npm run dev` :

```bash
git clone https://github.com/toleen-m/MedoraSupply.git
cd MedoraSupply
git checkout lab2-3

cp .env.example .env          # puis remplir .env (voir la section suivante) AVANT npm install

npm install                   # lance aussi « prisma generate » (postinstall)
npx prisma migrate deploy     # crée les tables et les contraintes CHECK
npx prisma generate
npx prisma db seed            # produits, comptes de test et commandes d'exemple
npm run build
npm test

# Dans un 2e terminal (voir « Paiement ») :
stripe listen --forward-to localhost:3000/api/webhooks/stripe

npm run dev                   # http://localhost:3000
```

Aucune option `--config` n'est nécessaire : Prisma trouve automatiquement [`prisma.config.ts`](prisma.config.ts).

## Configuration de l'environnement

Le fichier `.env` n'est **jamais déposé dans Git** (voir `.gitignore`). Ses noms de variables sont dans `.env.example`, sans valeurs :

| Variable | Description |
|---|---|
| `DATABASE_URL` | Chaîne de connexion PostgreSQL, commence par `postgresql://` (avec Neon : la connexion *pooled*) |
| `DATABASE_URL_UNPOOLED` | Facultative : connexion directe de Neon, utilisée pour les migrations. Laisser vide avec une autre base PostgreSQL : `DATABASE_URL` est alors utilisée |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | Clé publique Clerk (`pk_test_…`) |
| `CLERK_SECRET_KEY` | Clé secrète Clerk (`sk_test_…`) |
| `NEXT_PUBLIC_APP_URL` | Adresse du site, utilisée pour les retours de Stripe : `http://localhost:3000` |
| `STRIPE_SECRET_KEY` | Clé secrète Stripe **de test** (`sk_test_…` ; une clé `sk_live_` est refusée au démarrage) |
| `STRIPE_WEBHOOK_SECRET` | Secret `whsec_…` affiché par `stripe listen` (voir [Paiement](#paiement-stripe)) |

Les variables sont validées avec Zod ([`lib/validation/env.ts`](lib/validation/env.ts), utilisé par [`lib/env.ts`](lib/env.ts)) : si l'une est absente ou mal formée, le serveur affiche son **nom** (jamais sa valeur).

> ⚠️ Aucune clé secrète dans le code ni dans Git. Aucune donnée de carte bancaire n'est enregistrée par MedoraSupply : les paiements passent par Stripe Checkout.

## Comptes de test (seed)

Les rôles sont enregistrés dans **notre** base ; Clerk ne sert qu'à la connexion. À la première connexion, un compte Clerk dont le courriel (vérifié) est celui d'un utilisateur du seed est relié à cet utilisateur et **garde son rôle**.

| Courriel | Rôle | Données du seed |
|---|---|---|
| `toleen.admin+clerk_test@example.ca` | `ADMIN` | Accès à `/admin/commandes` et `/admin/produits/nouveau` |
| `unaiza+clerk_test@example.ca` | `CLIENT` | 1 commande payée, 1 commande annulée, 1 article dans le panier |
| `lea.tremblay+clerk_test@example.ca` | `CLIENT` | 1 commande en attente (paiement refusé, peut réessayer), 1 article dans le panier |

**Se connecter avec ces comptes** : sur `/sign-up`, créer le compte avec le courriel ci-dessus et n'importe quel mot de passe. En mode développement, Clerk accepte le code de vérification **`424242`** pour tout courriel contenant `+clerk_test` (aucun courriel n'est envoyé). Les connexions suivantes passent par `/sign-in`.

Toutes les données du seed sont fictives (`@example.ca`).

## Scénario de démonstration

1. Ouvrir http://localhost:3000 **sans être connecté** : le catalogue s'affiche (produits de la base, prix **avant taxes et taxes incluses**, disponibilité). La fiche d'un produit détaille aussi la TPS et la TVQ (ex. Gants médicaux : 12,99 $ avant taxes, 14,94 $ taxes incluses). Le **Stéthoscope** est indiqué indisponible (stock 0).
2. Rechercher « gants » : seuls les produits correspondants restent ; une recherche sans résultat affiche un message.
3. Ouvrir **Gants médicaux**, choisir une quantité de 2, cliquer sur « Ajouter au panier » : on est invité à se connecter (RM-01). Se connecter avec `unaiza+clerk_test@example.ca` (code `424242`).
4. Ajouter 2 boîtes de gants au panier. Ouvrir **Thermomètre numérique** (stock 5) : ajouter 3 thermomètres, puis encore 3. Le serveur refuse le 2e ajout (total 6 > stock) avec « Stock insuffisant : il reste 5 unités disponibles… » (le champ limite aussi la saisie, mais la vraie vérification est sur le serveur).
5. Ouvrir **Panier** : modifier une quantité, retirer un article. Le récapitulatif affiche chaque ligne, le sous-total, la TPS, la TVQ et le total en dollars canadiens (ex. 12,99 $ → TPS 0,65 $, TVQ 1,30 $, total 14,94 $), calculés sur le serveur. Recharger la page ou changer de navigateur : le panier est conservé (il est en base).
6. Cliquer sur **« Passer la commande et payer »** : la commande est créée (`PENDING`, stock réservé 30 minutes) et Stripe Checkout s'ouvre. Suivre ensuite le [scénario de paiement](#scénario-de-paiement).
7. Ouvrir **Mes commandes** : la liste montre chaque commande avec sa date, son total et son statut. Essayer d'ouvrir l'adresse d'une commande d'un autre client : page introuvable (RM-14).
8. Se déconnecter et se connecter avec `toleen.admin+clerk_test@example.ca` : le lien **Administration** apparaît. `/admin/commandes` liste toutes les commandes et leur statut de paiement ; le détail permet d'annuler une commande en attente. Sur l'accueil, chaque carte affiche le **stock disponible**, les unités **réservées** (commandes en attente dont la réservation est active) et **vendues** (commandes payées) ; le bouton **Ajouter une fourniture** ouvre le formulaire (prix en dollars, ex. `12,99`, enregistré en cents ; image facultative : un fichier déposé dans `public/produits/`, ex. `/produits/gants.jpg`).
9. Se reconnecter avec un compte **client** et ouvrir `/admin/commandes` directement : page introuvable. La vérification du rôle est faite sur le serveur (page **et** action), pas seulement en cachant le lien.

## Architecture

Trois couches séparées ; une Server Action ou un Route Handler valide, vérifie l'accès, appelle un service, puis répond :

```
 Navigateur
     │  formulaires (Server Actions), pages, retour de Stripe
     ▼
 app/                     1. Interface et points d'entrée
 ├─ pages (page.tsx)         lecture seulement, via les services
 ├─ app/actions/*.ts         Server Actions : safeParse (Zod) → contrôle d'accès → service
 └─ app/api/webhooks/stripe  Route Handler : corps brut → signature → service
     │
     ▼
 lib/                     2. Logique métier (testée avec Vitest)
 ├─ services/                panier, commande, paiement, webhook, catalogue, admin-commandes, admin-produits
 ├─ taxes.ts                 TPS / TVQ en cents
 ├─ acces.ts                 utilisateur courant et rôle (Clerk → notre User)
 └─ validation/              schémas Zod réutilisés
     │
     ▼
 lib/prisma.ts            3. Accès aux données : un seul PrismaClient (import "server-only")
     │
     ▼
 PostgreSQL               contraintes CHECK, index, clés uniques

 lib/stripe.ts  : un seul client Stripe (import "server-only", apiVersion fixée)
 lib/env.ts     : variables d'environnement validées (import "server-only")
```

Aucun composant client n'accède à Prisma : ils appellent seulement des Server Actions.

## Base de données

Le modèle est dans [`prisma/schema.prisma`](prisma/schema.prisma) ; les migrations, toutes commitées, dans [`prisma/migrations/`](prisma/migrations/). Une migration déjà poussée n'est jamais modifiée : on en ajoute une nouvelle.

| Modèle | Rôle |
|---|---|
| `User` | Utilisateur lié à Clerk, rôle `CLIENT` ou `ADMIN` |
| `Product` | Produit du catalogue (catégorie, prix, format de vente, stock, `isActive`) |
| `Panier` / `PanierItem` | Panier du client (un panier par utilisateur) : produit et quantité, **jamais le prix** |
| `Order` / `OrderItem` | Commande et lignes (copie du nom, du prix et du format au moment de l'achat) |
| `Payment` | Tentatives de paiement Stripe d'une commande |
| `Refund` | Demandes de remboursement |
| `WebhookEvent` | Événements Stripe déjà traités (clé unique : l'identifiant `evt_…`) |

Choix importants :

- Tous les montants sont en **cents** (`Int`, nom avec l'unité : `priceCents`, `totalCents`) : jamais de `Float` ni de `Decimal`.
- Tous les statuts sont des `enum` Prisma (`OrderStatus`, `PaymentStatus`, `RefundStatus`, `Role`).
- **Contraintes CHECK** (migration `ajout_contraintes_check`, écrite à la main) : stock jamais négatif, prix > 0, quantités > 0, et `totalCents = subtotalCents + tpsCents + tvqCents`.
- Les prix et les taxes sont **toujours relus et recalculés côté serveur** ; le schéma Zod d'ajout au panier est un `z.strictObject` sans prix.
- Un produit est désactivé (`isActive = false`) plutôt que supprimé, pour conserver l'historique des commandes.

```bash
npx prisma validate              # après toute modification de schema.prisma
npx prisma migrate dev --name x  # nouvelle migration (base de développement)
npx prisma studio                # explorer les données
```

> Ne jamais lancer `prisma migrate reset` sans l'accord de l'équipe : cette commande efface toutes les données.

## Transaction et concurrence

La création de la commande ([`lib/services/commande.ts`](lib/services/commande.ts), `creerCommande`) est **une seule transaction** `prisma.$transaction` : relire le panier, **réserver le stock**, créer la commande `PENDING` et ses lignes, vider le panier. Si une étape échoue, rien n'est enregistré.

La protection contre la survente est **dans la requête** : `updateMany` avec `where: { stock: { gte: quantite } }`, puis vérification de `count`. Si un autre client a pris le stock entre-temps, `count` vaut 0, toute la transaction est annulée et le client voit « Stock insuffisant pour « … ». Veuillez modifier votre panier. »

Preuve : [`scripts/essai-concurrence.ts`](scripts/essai-concurrence.ts) lance **20 commandes simultanées** sur un produit qui n'a que **3** unités (après le seed ; le script remet la base comme avant) :

```bash
npm run essai:concurrence
# équivalent : npx tsx --conditions=react-server scripts/essai-concurrence.ts
```

(L'option `--conditions=react-server` est nécessaire parce que `lib/prisma.ts` commence par `import "server-only"`.)

Sortie obtenue :

```
Ventes réussies : 3
Refus « Stock insuffisant » : 17
Stock final : 0

RÉUSSI : aucune survente.
Nettoyage fait, stock remis à 5.
```

## Paiement (Stripe)

Mode test seulement. Route du webhook : **`POST /api/webhooks/stripe`** ([`app/api/webhooks/stripe/route.ts`](app/api/webhooks/stripe/route.ts)).

### Parcours d'une commande

1. Le client connecté confirme son panier. La transaction ci-dessus crée la commande `PENDING` et **réserve le stock pendant 30 minutes** (RM-21).
2. Une Server Action crée la session **Stripe Checkout** ([`lib/services/paiement.ts`](lib/services/paiement.ts)) :
   - montants lus dans **la commande enregistrée** (`price_data`, `unit_amount` en cents), une ligne par produit **plus une ligne TPS et une ligne TVQ** ; le code vérifie que la somme envoyée est exactement `totalCents` ; aucun identifiant `price_…` codé en dur ;
   - `client_reference_id` et `metadata.orderId` ; l'identifiant de la session est enregistré dans `Order.stripeSessionId` ;
   - `idempotencyKey` liée à la commande (`checkout_<idCommande>_<expires_at>`) : une requête renvoyée ne crée pas de deuxième session ;
   - `expires_at` à **31 minutes** (minimum de 30 minutes exigé par Stripe, plus une marge) ; la réservation est prolongée jusqu'à la fin de la session ;
   - `redirect()` est appelé en dehors du `try/catch`.
3. **Compensation** : si la session ne peut pas être créée (Stripe indisponible), la commande passe à `CANCELED`, le stock est rendu et le panier est remis, **dans une transaction** ; le client voit un message et peut réessayer.
4. Stripe envoie un **webhook signé**. La commande passe à `PAID` **uniquement** là (RM-11).
5. Pages de retour ([`app/paiement/`](app/paiement/)) :
   - **`/paiement/succes?session_id=cs_…`** : `session_id` est validé avec Zod, la commande est retrouvée **par `stripeSessionId`** (pour le client connecté seulement) et son état est lu dans la base. La page ne marque jamais rien comme payé : « Paiement en cours de vérification » (bouton Actualiser) tant que le webhook n'est pas arrivé, puis « Paiement confirmé ». Un `session_id` absent, mal formé ou inconnu affiche « Paiement introuvable » ;
   - **`/paiement/annule?commande=<id>`** : le paramètre est validé ; la page explique que la commande n'est pas payée et donne **l'heure limite de la réservation, à l'heure de Montréal** (`timeZone: "America/Toronto"`), avec le bouton « Payer » pour reprendre.

### Webhook

- Le corps est lu **brut** (`await request.text()`) et vérifié avec `stripe.webhooks.constructEvent(corps, en-tête stripe-signature, STRIPE_WEBHOOK_SECRET)`.
- Signature absente ou invalide : **400**, rien n'est modifié. Événement non traité : **200** (ignoré). Erreur pendant le traitement : 500, et Stripe renverra l'événement.
- **Idempotence** : l'événement est enregistré dans `WebhookEvent` (`evt_…` unique) **dans la même transaction** que son traitement. Si le traitement échoue, l'événement n'est pas marqué traité. Un événement reçu une 2e fois répond 200 et ne change rien (pas de 2e changement de statut, pas de stock rendu deux fois).

| Événement Stripe | Effet |
|---|---|
| `checkout.session.completed` | Vérifie `payment_status === "paid"`, la devise `cad` et `amount_total === totalCents`, puis `PENDING` → `PAID` (condition `status: "PENDING"` dans la requête) et `Payment` → `SUCCEEDED` |
| `payment_intent.succeeded` | Même confirmation (sans double traitement) |
| `payment_intent.payment_failed` | `Payment` → `FAILED` ; la commande reste `PENDING`, le client peut réessayer (US-10) |
| `checkout.session.expired` | `PENDING` → `CANCELED` et stock rendu, dans une transaction |

### États de la commande

```mermaid
stateDiagram-v2
    [*] --> PENDING : « Passer la commande »<br/>(stock réservé 30 min)
    PENDING --> PAID : webhook checkout.session.completed<br/>ou payment_intent.succeeded<br/>(montant et devise vérifiés)
    PENDING --> CANCELED : webhook checkout.session.expired<br/>(stock rendu)
    PENDING --> CANCELED : session Stripe impossible à créer<br/>(compensation : stock rendu, panier remis)
    PENDING --> CANCELED : réservation finie sans session Stripe,<br/>ou annulation par l'administrateur (stock rendu)
    PAID --> [*]
    CANCELED --> [*]
```

Un paiement refusé (`payment_intent.payment_failed`) ne change pas le statut : la commande reste `PENDING` jusqu'au paiement ou à l'expiration. **Une commande `PAID` ne revient jamais à `PENDING` ni à `CANCELED`** : toutes les mises à jour exigent `status: "PENDING"` dans la requête.

### Tester les webhooks en local

1. Se connecter à Stripe :

   ```bash
   stripe login
   ```

2. Dans un **deuxième terminal**, transférer les événements au serveur local :

   ```bash
   stripe listen --print-secret
   ```

   La commande affiche `Your webhook signing secret is whsec_…` : copier cette valeur dans **`STRIPE_WEBHOOK_SECRET`** du fichier `.env`. 

   Puis:
   
   ```bash
   stripe listen --forward-to localhost:3000/api/webhooks/stripe --events checkout.session.completed,payment_intent.succeeded,payment_intent.payment_failed,checkout.session.expired
   ```

   Laisser ce terminal ouvert et (re)démarrer `npm run dev`: chaque événement y apparaît avec la réponse du serveur (`[200]`).

   (Facultatif) Pour ne recevoir que les événements traités : ajouter `--events checkout.session.completed,payment_intent.succeeded,payment_intent.payment_failed,checkout.session.expired`.

### Scénario de paiement

Cartes de test publiques de Stripe (date d'expiration future, CVC et code postal quelconques) :

| Cas | Comment | Résultat attendu |
|---|---|---|
| **Paiement réussi** | Payer avec `4242 4242 4242 4242` | Retour sur `/paiement/succes` : « Paiement en cours de vérification », puis « Paiement confirmé » (bouton Actualiser) ; commande `PAID` (aussi dans `/admin/commandes`) ; `stripe listen` affiche `checkout.session.completed --> [200]` |
| **Paiement refusé** | Payer avec `4000 0000 0000 9995` (fonds insuffisants) | Stripe affiche le refus et on peut réessayer sur la même page ; `Payment` → `FAILED`, la commande reste `PENDING` (jamais payée) |
| **Abandon** | Sur la page Stripe, cliquer sur la flèche de retour (« ← ») | Retour sur `/paiement/annule` : « Paiement non terminé », l'heure limite de la réservation (heure de Montréal) et le bouton « Payer » ; la commande reste `PENDING` tant que la réservation est active |
| **Expiration** | `npm run expirer:session -- <idCommande>` (l'id est dans l'adresse `/commandes/<id>`) | `stripe listen` affiche `checkout.session.expired --> [200]` ; la commande passe à `CANCELED` et son stock est rendu |
| **Événement en double** | `stripe events resend evt_…` (un identifiant affiché par `stripe listen`) | `stripe listen` affiche `[200]` ; le serveur répond `"resultat":"deja-traite"` et rien ne change (statut, stock) |

Le script d'expiration ([`scripts/expirer-session.ts`](scripts/expirer-session.ts)) appelle `stripe.checkout.sessions.expire(id)` ; il accepte aussi directement un `cs_test_…`. Équivalent avec Stripe CLI : `stripe checkout sessions expire cs_test_…`.

### Tests automatisés

`npm test` lance les tests Vitest : taxes (dont les exemples du cahier des charges), panier, commande et compensation, paiement (lignes Stripe, idempotence), webhook (vraies signatures, 400, idempotence, expiration), contrôle d'accès et validation.

## Captures d'écran

Dans [`docs/captures/`](docs/captures/) :

| Fichier | Contenu |
|---|---|
| `01-catalogue.png` | Catalogue (produits de la base, prix, produit indisponible) |
| `02-panier-recapitulatif.png` | Panier et récapitulatif avec sous-total, TPS, TVQ et total |
| `03-stock-insuffisant.png` | Message d'erreur quand la quantité dépasse le stock |
| `04-admin-commandes.png` | Page d'administration des commandes |
| `05-stripe-dashboard-metadata.png` | Paiement dans le Dashboard Stripe, avec `orderId` dans les métadonnées |
| `06-stripe-listen-200.png` | Terminal `stripe listen` avec des réponses `[200]` |
| `07-commande-payee.png` | La commande `PAID` dans l'application |

## Limites connues

- **Sans `stripe listen`**, aucun webhook n'arrive en local : une commande envoyée à Stripe reste `PENDING`, même payée. Une commande `PENDING` **sans** session Stripe est annulée automatiquement à la fin de sa réservation.
- **Pas de reçu par courriel** (US-09 critère 2, RM-23) : reporté à la version 2 faute de temps. La confirmation est affichée sur la page de la commande.
- Les demandes de remboursement existent dans le modèle de données et le seed, mais leur interface n'est pas encore faite.
- **Pas de téléversement d'image** (US-14) : reporté à la version 2. En version 1, l'administrateur saisit le chemin d'une image déjà déposée dans `public/produits/` (ex. `/produits/gants.jpg`). En version 2, le formulaire aura un bouton « Choisir un fichier ». Le serveur vérifiera le type et la taille du fichier, puis l'enverra à un service de stockage (par exemple Vercel Blob). `Product.imageUrl` gardera seulement l'adresse renvoyée par ce service.

## Structure du projet

```
app/                 Pages, Server Actions (app/actions/) et Route Handler du webhook (app/api/webhooks/stripe/)
lib/                 Logique métier testée : services/, taxes.ts, acces.ts, env.ts, prisma.ts, stripe.ts, validation/
prisma/              schema.prisma, migrations/ (toutes commitées), seed.ts
scripts/             essai-concurrence.ts, expirer-session.ts
docs/                Cahier des charges, diagrammes, captures, journal IA
```

## Convention de commit

```
type : US-xx description
```

Types : `feat`, `update`, `docs`, `chore`, `test`, `fix`. Exemple : `feat : US-06 ajout d'un produit au panier`.

## Équipe

| Membre | Rôle |
|---|---|
| Toleen Msabeh | Back-end et paiements (Prisma, commandes, prix et taxes, Stripe, webhooks) |
| Unaiza Bhatti | Front-end et catalogue (interfaces Next.js, authentification, catalogue, panier, administration) |
