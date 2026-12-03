# CLAUDE.md

# MedoraSupply
Plateform web de boutique en ligne de fournitures médicales destiné aux professionnels de la santé.
- participants: achetent des fournitures médicales (paiement unique, Stripe Checkout)
- cahier des charges : @docs/cahier-des-charges.md (identifiants US-xx, RM-xx, ENF-xx)
- diagramme de classes: @docs/classes.md

# Stack
Next.js (App Router, TypeScript strict) . Tailwind . Prisma + PostgreSQL (Neon) . Clerk . Stripe . Zod . Vitest

# Commandes
- `npm run dev` : serveur de developpement
- `npm test` : tests Vitest, a lancer apres chaque modifications.
- `npm run lint` et `npm run build` : doivent passer avant chaque commit
- `npx prisma validate` : Apres toute modification de `prisma/schema.prisma`

# Structure
- `app/` : pages et Route Handlers (`app/api/.../route.ts`) ; `app/actions/` Server Actions
- `lib/` : logique metier pure et testee (taxes, prix, acces) ; tests a cote : `lib/*.test.ts`
- `prisma/schema.prisma` : modele de donnees
- `docs/` : cahier des charges, diagramme de classes, journal IA

# Regles metier (cahier des charges)
- RM-01 Un client doit être connecté pour passer une commande (Clerk).
- RM-02 La quantité ajoutée au panier ne doit jamais dépasser le stock disponible (vérification côté serveur).
- RM-05 Prix unitaire fixe par produit : montant d'une ligne = `priceCents` × quantité (quantité libre, limitée par le stock).
- RM-06 Le sous-total, la TPS (5 %) et la TVQ (9,975 %) sont calculees en cents (arrondies taxe par taxe).
- RM-07 Le nom et le prix des produits sont copiés dans `OrderItem` au moment de l'achat (snapshot).
- RM-08 Le prix et les taxes doivent toujours être recalculés côté serveur à partir de la base de données.
- RM-09 Tous les montants sont enregistrés en cents (`Int`).
- RM-11 Une commande passe à `PAID` uniquement après la validation d'un webhook Stripe signé.
- RM-13 Un webhook Stripe déjà traité ne doit jamais être traité une deuxième fois (idempotence).

# Interdits
- Jamais de `Float` ni `Decimal` pour l'argent : `Int` en cents
- Jamais de chaine libre pour un statut : `enum` Prisma
- jamais `prisma migrate reset`, `git push --force`, `git reset --hard` sans mon accord
- jamais de numero de carte, CVV ou cle secrete en BD ou dans le code
- Jamais lire ni afficher `.env` (utiliser `.env.example` pour les noms de variables)
- Jamais nouveau paquet npm sans me demander

# Facon de travailler
- Propose un plan avant de coder ; une tache a la fois
- Apres chaque modification : `npm test` et `npm run lint`
- Commit : `type : US-xx description` (feat, update, docs, chore, test, fix)
- Reponds en francais ou Anglais quand demander 
- Si une regle metier ou un nom de champ manque : pose la question, NE DEVINE PAS.