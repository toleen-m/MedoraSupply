# CLAUDE.md

# MedoraSupply
Plateform web de boutique en ligne de fournitures médicales destiné aux professionnels de la santé.
- participants: achetent des fournitures médicales (paiement unique, Stripe Checkout)
- cahier des charges : @docs/cahier-des-charges.md (identifiants US-xx, RM-xx, ENF-xx)
- diagramme de classes: @docs/classes.md
- README : installation, comptes de test, scenario de demonstration, section Paiement
- Reporte a la version 2 : recu par courriel (US-09 criteres 2-3, RM-23), interface des remboursements, televersement d'image (US-14 ; v1 : chemin vers `public/produits/`)

# Stack
Next.js 16 (App Router, `cacheComponents`, TypeScript strict) . Tailwind . Prisma 7 + PostgreSQL (Neon) . Clerk . Stripe (mode test) . Zod . Vitest
- Prisma 7 : configuration dans `prisma.config.ts` (nom obligatoire, aucune option `--config`) ; client genere dans `app/generated/prisma`
- Next.js 16 : middleware dans `proxy.ts` ; `params` / `searchParams` / base lus dans un `<Suspense>`

# Commandes
- `npm run dev` : serveur de developpement
- `npm test` : tests Vitest, a lancer apres chaque modifications.
- `npm run lint` et `npm run build` : doivent passer avant chaque commit
- `npx prisma validate` : Apres toute modification de `prisma/schema.prisma`
- `npx prisma migrate deploy` puis `npx prisma db seed` : installation sur une base vide (le seed efface les donnees : jamais sur la base partagee sans mon accord)
- `stripe listen --forward-to localhost:3000/api/webhooks/stripe` : webhooks en local (le secret `whsec_` affiche va dans `STRIPE_WEBHOOK_SECRET`)
- `npm run essai:concurrence` : 20 commandes simultanees sur un stock de 3 (aucune survente) ; ecrit dans la base puis la remet comme avant
- `npm run expirer:session -- <idCommande | cs_test_...>` : provoque `checkout.session.expired`
- Les scripts `tsx` qui importent `lib/prisma.ts`, `lib/stripe.ts` ou `lib/env.ts` exigent `--conditions=react-server` (a cause de `server-only`)

# Structure
- `app/` : pages ; `app/actions/` Server Actions (minces : safeParse -> acces -> service -> reponse) ; `app/api/webhooks/stripe/route.ts` webhook ; `app/paiement/succes` et `app/paiement/annule` pages de retour de Stripe
- `lib/services/` : logique metier testee (panier, commande, paiement, webhook, catalogue, etat-paiement, format) ; tests a cote : `*.test.ts`
- `lib/validation/` : schemas Zod reutilises ; `lib/taxes.ts` : TPS/TVQ en cents ; `lib/acces.ts` : utilisateur courant et role
- `lib/prisma.ts` (PrismaClient unique), `lib/stripe.ts` (client Stripe unique, `apiVersion` fixee), `lib/env.ts` (variables validees) : tous `import "server-only"`
- `prisma/` : `schema.prisma`, `migrations/` (une migration poussee n'est jamais modifiee : on en ajoute une), `seed.ts`
- `scripts/` : `essai-concurrence.ts`, `expirer-session.ts`
- `docs/` : cahier des charges, diagramme de classes, captures, journal IA

# Regles metier (cahier des charges)
- RM-01 Un client doit être connecté pour passer une commande (Clerk).
- RM-02 La quantité ajoutée au panier ne doit jamais dépasser le stock disponible (vérification côté serveur).
- RM-05 Prix unitaire fixe par produit : montant d'une ligne = `priceCents` × quantité (quantité libre, limitée par le stock).
- RM-06 Le sous-total, la TPS (5 %) et la TVQ (9,975 %) sont calculees en cents (arrondies taxe par taxe).
- RM-07 Le nom et le prix des produits sont copiés dans `OrderItem` au moment de l'achat (snapshot).
- RM-08 Le prix et les taxes doivent toujours être recalculés côté serveur à partir de la base de données.
- RM-09 Tous les montants sont enregistrés en cents (`Int`).
- RM-11 Une commande passe à `PAID` uniquement après la validation d'un webhook Stripe signé.
- RM-13 Un webhook Stripe déjà traité ne doit jamais être traité une deuxième fois (idempotence) : `WebhookEvent` et traitement dans la même transaction.
- RM-14 Un client ne voit que ses propres commandes (requêtes filtrées par `userId`).
- RM-21 Stock réservé 30 min à la création de la commande `PENDING` (`updateMany` avec `stock >= quantite` dans la requête) ; session Stripe de 31 min ; stock rendu une seule fois à l'annulation ou l'expiration ; une commande `PAID` ne revient jamais à `PENDING` ni `CANCELED`.
- Session Checkout : montants lus dans la commande (+ lignes TPS et TVQ, somme = `totalCents`), `metadata.orderId`, `client_reference_id`, `idempotencyKey` liee a la commande ; si Stripe echoue a la creation : compensation (commande `CANCELED`, stock rendu, panier remis).

# Interdits
- Jamais de `Float` ni `Decimal` pour l'argent : `Int` en cents
- Jamais de chaine libre pour un statut : `enum` Prisma
- jamais `prisma migrate reset`, `git push --force`, `git reset --hard` sans mon accord
- jamais de numero de carte, CVV ou cle secrete en BD ou dans le code
- Jamais lire ni afficher `.env` (utiliser `.env.example` pour les noms de variables)
- Jamais nouveau paquet npm sans me demander
- Jamais de cle `sk_live_` : mode test Stripe seulement (refusee par `lib/env.ts`)

# Facon de travailler
- Propose un plan avant de coder ; une tache a la fois
- Apres chaque modification : `npm test` et `npm run lint`
- Commit : `type : US-xx description` (feat, update, docs, chore, test, fix) ; jamais de commit sans mon accord ; petits commits
- Reponds en francais ou Anglais quand demander 
- Si une regle metier ou un nom de champ manque : pose la question, NE DEVINE PAS.