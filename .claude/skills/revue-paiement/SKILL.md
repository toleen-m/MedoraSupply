---
name: revue-paiement
description: Relit les changements non commites lies au panier, au paiement, aux taxes ou aux webhooks Stripe et signale les violations des regles metiers de MedoraSupply. A utiliser avant un commit qui touche a Stripe, les prix ou les commandes.
disable-model-invocation: true
allowed-tools: Read, Grep, Bash(git diff:*)
---

## Changements a relire
`git diff HEAD`

## Ce que tu dois verifier

Relit uniquement les changements ci-dessus (et les fichiers qu'ils touchent indirectement si necessaire)
Pour chaque point, reponds **OK**, **A CORRIGER** (avec le fichier et la ligne correspondante) ou **NON CONCERNE**:

1. **Montants en cents (RM-05, RM-08, RM-09)**
   - Tous les montants sont des `Int` en cents : aucun `Float`, `Decimal`, `parseFloat` ou `toFixed` dans les calculs.
   - Le montant d'une ligne = `priceCents` x `quantite`, recalcule cote serveur a partir de la base de donnees.
   - Aucun prix, sous-total ou total envoye par le navigateur n'est utilise tel quel.

2. **Taxes (RM-06)**
   - TPS = 5 % et TVQ = 9,975 %, calculees sur le sous-total en cents, arrondies taxe par taxe (pas sur le total).
   - Sous-total, TPS, TVQ et total sont stockes et affiches separement.
   - Verification : 1299 -> TPS 65, TVQ 130, total 1494 ; 5990 -> TPS 300, TVQ 598, total 6888.

3. **Panier et stock (RM-02, RM-03, RM-22)**
   - La quantite est un entier entre 1 et 99 (RM-26).
   - L'ajout ou la modification est refuse si la quantite depasse le stock disponible.
   - Un produit inactif (`isActive = false`) ne peut pas etre ajoute au panier ni a une commande.

4. **Creation de commande (RM-07, RM-10, RM-21, ENF-13)**
   - La commande est creee avec le statut `PENDING`.
   - `OrderItem` copie `productName`, `unitPriceCents` et `saleFormat` au moment de l'achat (snapshot).
   - Le stock est reserve (decremente) a la creation de la commande `PENDING`, dans la meme transaction Prisma, avec un `updateMany` dont le `where` contient `stock: { gte: quantite }` puis une verification de `count` (pas de survente si deux clients commandent en meme temps) - RM-21.
   - `reservedUntil` = creation + 30 minutes.
   - Si la commande passe a `CANCELED` (session expiree ou echec de creation de la session), le stock est rendu une seule fois (`updateMany` avec `status: "PENDING"` dans le `where`).
   - Le stock et les prix sont reverifies juste avant la redirection vers Stripe (UC-08, 5a).

5. **Webhooks Stripe (RM-11, RM-12, RM-13, RM-23, ENF-08, ENF-09)**
   - La signature est verifiee avec `stripe.webhooks.constructEvent` sur le corps brut (`req.text()`), avec `STRIPE_WEBHOOK_SECRET`.
   - Une signature invalide renvoie une erreur 400 et ne change aucun statut.
   - La commande passe a `PAID` uniquement depuis le webhook, jamais depuis la `success_url` ou le client.
   - Idempotence : `WebhookEvent.stripeEventId` est unique et un evenement deja enregistre n'est pas retraite.
   - Le montant recu de Stripe est compare au `totalCents` de la commande avant la confirmation (UC-09, 7a).
   - Un paiement echoue laisse la commande non payee et le `Payment` passe a `FAILED`.
   - Une session expiree (`checkout.session.expired`) fait passer la commande a `CANCELED` et rend le stock.
   - Une commande `PAID` ne revient jamais a `PENDING` ni a `CANCELED`.
   - Un seul recu est envoye (`receiptSentAt` est verifie avant l'envoi).

6. **Remboursements (RM-17, RM-18, RM-19, RM-20)**
   - Une demande n'est possible que pour une commande `PAID` appartenant au client connecte.
   - Seul un `ADMIN` (verifie cote serveur) peut approuver ou refuser une demande.
   - Le remboursement passe par l'API Stripe Refund sur le paiement d'origine (`stripePaymentIntentId`).
   - `Refund` passe a `COMPLETED` et `Order` a `REFUNDED` seulement apres la confirmation de Stripe (`charge.refunded`), pas au moment du clic.
   - Le montant rembourse ne depasse pas le montant paye.
7. **Validation** : les entrees du client sont-elles validees cote serveur ?
8. **Secrets** : aucune cle, aucun `console.log(process.env)`, aucune numero de carte ?

Termine par un resume en une ligne : `X point A CORRIGER` 
Ne modifie aucun fichier, tu fais une revue, pas une correction.
Si le diff est vide, dis simplement qu'il n y a aucun changement a relire.