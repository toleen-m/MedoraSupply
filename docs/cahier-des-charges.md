# Cahier des charges — MedoraSupply

**Plateforme de gestion de congrès et de journées scientifiques**

| | |
|---|---|
| Cours | 420-951-MA Applications Web transactionnelles — groupe 25604 |
| Document | Laboratoire 1 |
| Version | 1.0  |
| Option | B — nouveau projet |
| Équipe | 2 membres |
| Modèle de paiement | paiement unique (fournitures médicales) |
| Stack | Next.js (App Router, TypeScript), Prisma, PostgreSQL (Neon), Clerk, Stripe, Zod, Vitest |

---

## 1. Contexte et vision

### 1.1 Le problème

MedoraSupply est un projet de boutique en ligne de fournitures médicales destiné aux professionnels de la santé. 
Problème : Les professionnels de la santé ont besoin de matériel médical pour travailler tous les jours. Ils doivent parfois commander leurs produits auprès de plusieurs fournisseurs. Cela peut prendre du temps et compliquer la gestion des commandes. 
Public cible : Hôpitaux, cliniques, cabinets médicaux et dentaires, centres de soins et autres professionnels autorisés 

### 1.2 La vision : Why, How, What

| | |
|---|---|
| **Why** | Nous voulons faciliter l'achat de fournitures médicales pour les professionnels de la santé, peu importe la taille de leur établissement.  |
| **How** | En proposant un site Web facile à utiliser, avec des produits classés par catégorie, des prix clairs et un processus de commande simple.  |
| **What** | Une boutique en ligne où les professionnels peuvent acheter du matériel hospitalier et des fournitures médicales. |

### 1.3 Objectifs du projet

1. Faciliter l’achat de fournitures médicales grâce à un catalogue organisé par catégories
2. Faciliter l’achat de fournitures médicales grâce à des prix transparents et un parcours de commande simple.
3. Permettre aux établissements de santé de commander des quantités correspondant à leurs besoins.
4. Permettre aux établissements de santé de commander par des paiements uniques.


### 1.4 Analyse de la concurrence

| Solution | Forces | Faiblesses pour notre public |
|---|---|---|
| Medline Canada | Grand choix de produits médicaux  | Une application simple, conçue pour notre projet scolaire |
| McKesson Canada  |  Réseau de distribution et choix de produits. | Une commande facile avec un panier clair. |


### 1.5 Public cible

Hôpitaux, cliniques, cabinets médicaux et dentaires, centres de soins et autres professionnels autorisés 

---

## 2. Analyse

### 2.1 Analyse SWOT

| | Positif | Négatif |
|---|---|---|
| **Interne** | **Forces** - Équipe issue du milieu académique - Les produits sont regroupés dans un catalogue en ligne - L'application peut afficher les stocks disponibles - Commandes simples et rapides  | **Faiblesses** - Petit équipe technique - Il faut apprendre a gerer les paiements et les commandes de facon securisée - Besoin de trouver des fournisseurs fiables - Gestion des stocks et des livraisons  |
| **Externe** | **Opportunités** - Les établissements de santé ont besoin de matériel régulièrement - Les paiements en ligne permettent de commander sans se déplacer qui est devenue plus populaire - Possibilité de développer des partenariats avec des cliniques et des fournisseurs médicaux. | **Menaces** - Des concurrents connus vendent déjà du matériel médical - Des erreurs de paiement peuvent faire perdre la confiance d'un client - Les données personnelles des clients doivent être protégées, notamment selon les règles applicables au Québec - Règles à respecter pour certains produits médicaux  |

**Conséquences pour le projet :** L'application doit protéger les comptes et les données des clients, notamment la Loi 25 au Québec. L'application doit éviter les doubles commandes et les erreurs de paiement, 

### 2.2 Personas

#### Marie, 38 ans — responsable des achats

| | |
|---|---|
| Profil | Sophie travaille dans une clinique au Québec. Elle doit commander régulièrement des gants, des masques, des blouses et d'autres fournitures médicales. Elle utilise un ordinateur pour son travail. |
| Objectifs | Elle veut acheter les bons produits rapidement, respecter le budget de la clinique et s'assurer que les produits sont disponibles. |
| Irritants | Elle perd du temps à chercher les produits; Elle doit comparer les prix et les quantités de different fournisseurs; Elle n'aime pas les frais cachés |
| Comportements | Elle utilise son ordinateur au travail. Elle compare les produits et les prix en ligne. Elle préfère une application claire, professionnelle et facile à utiliser. |
| Qui paie ? | Employeur, organisme. Elle a besoin d'une **facture** avec TPS et TVQ. |
| Modèle | paiement unique (fournitures médicales) |


### 2.3 Les 7 P

| P | MedoraSupply |
|---|---|
| Produit | Une boutique en ligne permettant aux professionnels de la santé d’acheter facilement des fournitures médicales. |
| Prix | Des prix abordables et transparents, avec un paiement unique par commande et des taxes affichées avant le paiement. |
| Place | Un site Web accessible sur ordinateur et téléphone, sans installation. |
| Promotion | Réseaux sociaux, bouche-à-oreille et référencement sur les moteurs de recherche. |
| Personnes | Une équipe de deux personnes qui gère le site, les produits, les commandes et le service à la clientèle; support par courriel en français et en anglais. |
| Processus | Le client consulte les produits, les ajoute au panier, vérifie le total, paie et reçoit une confirmation de commande. |
| Preuve physique | Un site sécurisé avec des descriptions détaillées, des prix clairs, des informations sur les stocks et des reçus. |


---

## 3. Modèle de paiement

MedoraSupply utilise un modèle **unique**, obligatoire pour une équipe de 2 car il y'a un **paiement unique** pour chaque commande.

### 3.1 grille tarifaire

| Produit | Prix(CAD) | Ce qui est inclus | Quantite possibles | 
|---|---|---|---|
| Gants medicaux | 12.99 $ | Boite de 100 gants. | 1, 2, 5, 10, 20, 30 boites |
| Masques médicaux | 9,99 $ | Boîte de 50 masques | 1, 2, 5, 10, 20, 30 boîtes |
| Désinfectant pour les mains | 7,99 $ | Flacon de 500 ml | 1, 2, 5, 10, 20 flacons |
| Blouses médicales jetables | 24,99 $ | Paquet de 10 blouses | 1, 2, 5, 10 paquets |
| Charlottes médicales | 8,99 $ | Paquet de 100 unités | 1, 2, 5, 10, 20 paquets |
| Couvre-chaussures jetables | 11,99 $ | Paquet de 100 unités | 1, 2, 5, 10, 20 paquets |
| Lingettes désinfectantes | 14,99 $ | Contenant de 160 lingettes | 1, 2, 5, 10 contenants |
| Bandages adhésifs | 5,99 $ | Boîte de 100 bandages | 1, 2, 5, 10, 20 boîtes |
| Ruban médical | 4,99 $ | Rouleau de 2,5 cm × 9 m | 1, 2, 5, 10, 20 rouleaux |
| Seringues médicales | 15,99 $ | Boîte de 100 seringues | 1, 2, 5, 10 boîtes |
| Aiguilles médicales | 12,99 $ | Boîte de 100 aiguilles | 1, 2, 5, 10 boîtes |
| Thermomètre numérique | 18,99 $ | 1 thermomètre | 1, 2, 5, 10 unités |
| Stéthoscope | 34,99 $ | 1 stéthoscope | 1, 2, 5, 10 unités |
| Compresses alcoolisées | 7,49 $ | Boîte de 100 tampons | 1, 2, 5, 10, 20 boîtes |


> on se concentre sur ces categories: Protection : gants, masques médicaux, blouses, charlottes. Désinfection : désinfectant pour les mains, lingettes désinfectantes, compresses alcoolisées. Soins et pansements : compresses de gaze, bandages, ruban médical. Équipement : thermomètre et oxymètre.


### 3.2 Taxes : exemples de calcul

Les prix sont affichés **avant taxes**. La TPS (5 %) et la TVQ (9,975 %) sont calculées sur le montant après rabais, **en cents**, et arrondies taxe par taxe.

| Achat | Sous-total | TPS | TVQ | Total |
|---|---:|---:|---:|---:|
| Gants médicaux  | 12,99 $ | 0,65 $ | 1,30 $ | **14,94 $** |
| Masques médicaux (2 boites) | 19,98 $ | 1,00 $ | 1,99 $ | **22,97 $** |
| Bandages adhésifs (10 boites) | 59,90 $ | 3,00 $ | 5,98 $ | **68,88 $** |


### 3.3 Les cas de paiement

| Cas | Situation | Ce que voit le client | Ce que fait le système |
|---|---|---|---|
| Achat réussi | Le client paie une commande avec succès. | Un message de confirmation avec le numéro de commande et le reçu. | Stripe confirme le paiement. Le système met la commande au statut « Payée » et envoie un courriel de confirmation. |
| Paiement refusé | La carte bancaire est refusée par Stripe. | Un message indiquant que le paiement a échoué et qu'il peut réessayer. | Le système conserve la commande comme non payée et affiche une option pour recommencer le paiement. | 
| Paiement abandonné | Le client quitte la page de paiement Stripe sans terminer la transaction. | Un message indiquant que le paiement n'a pas été terminé. | Le système conserve la commande au statut « En attente » ou l'annule après un délai défini. | 
| Paiement en double | Stripe envoie plusieurs fois la même confirmation de paiement. | Le client voit une seule confirmation de commande. | Le système reconnaît l'événement déjà traité et évite de confirmer ou facturer deux fois la commande. | 
| Demande de remboursement | Le client demande le remboursement d'une commande déjà payée. | Un message indiquant que sa demande a été envoyée. | Le système enregistre la demande et la transmet à l'administrateur. | 
| Remboursement approuvé | L'administrateur accepte la demande. | Une confirmation indiquant que le remboursement a été effectué ou est en traitement. | Le système demande le remboursement à Stripe et met à jour le statut après confirmation. | 
| Remboursement refusé | L'administrateur refuse la demande. | Un message indiquant que la demande est refusée. | Le système enregistre le refus et informe le client par courriel. | 


### 3.4 Événements Stripe écoutés par le serveur

| Événement | Situation | Réaction de MedoraSupply |
|---|---|---|
| `checkout.session.completed` | Le client termine le processus de paiement Stripe Checkout. | Le serveur vérifie les informations de la session et traite la confirmation du paiement si celui-ci est réussi. | 
| `payment_intent.succeeded` | Le paiement est réussi. | Le serveur met à jour le paiement au statut « Réussi » et la commande au statut « Payée ».  |
| `payment_intent.payment_failed` | Le paiement est refusé ou échoue. | Le serveur enregistre l'échec du paiement et permet au client de réessayer. | 
| `checkout.session.expired` | Le client ne termine pas le paiement avant l'expiration de la session. | Le serveur enregistre l'expiration et conserve la commande comme non payée. | 
| `charge.refunded` | Un remboursement est effectué sur un paiement. | Le serveur met à jour le remboursement et le statut de la commande selon le montant remboursé. |


---

## 4. Périmètre

| Inclus (cette session) | Exclu (version 2 ou jamais) |
|---|---|
| Consultation du catalogue de fournitures médicales. | Application mobile native |
| Consultation des descriptions et des prix des produits.  | Paiement en plusieurs devises |
| Affichage des produits vendus en lots ou en grandes quantités. | Vente de produits directement aux particuliers. |
| Sélection des produits et des quantités souhaitées. | Fabrication ou personnalisation des produits médicaux.  |
| Affichage des prix de gros et des tarifs selon les quantités commandées. | Gestion des opérations internes des établissements de santé.  |
| Ajout, modification et retrait de produits dans le panier. | Abonnement |
| Calcul du sous-total, des taxes applicables et du montant total. | Interface en anglais |
| Paiement Stripe Checkout (paiement unique) |  |
| Webhooks, reçus et factures par courriel |  |
| Demandes et approbation de remboursement |  |
| Interface responsive, en français | |

---

## 5. Acteurs et cas d'utilisation

### 5.1 Acteurs

| Acteur | Type | Rôle |
|---|---|---|
| Visiteur  | Principal | Personne non connectée qui consulte le catalogue et recherche des produits. |
| Utilisateur | Principal (abstrait) | Toute personne possédant un compte ; parent du Client et de l’Administrateur. |
| Client | Principal | Consulte les produits, gère son panier, passe des commandes et effectue des paiements.  |
| Administrateur  | Principal | Gère les produits, les commandes, les clients et les informations du site.  |
| Stripe | Secondaire (système) | Traite les paiements, confirme les transactions et permet le traitement des remboursements. . |
| Service de courriel | Secondaire (système) | Envoie les reçus, les factures et les avis d'échec de paiement. |
| Clerk  | Secondaire (système)  | Gère la création des comptes, la connexion et l’authentification des utilisateurs.  |

### 5.2 Cas d'utilisation

| ID | Cas d'utilisation | Acteur principal | Acteurs secondaires | Relations |
|---|---|---|---|---|
| UC-01 | Consulter le catalogue de produits | Visiteur | — | — |
| UC-02 | Rechercher un produit | Visiteur | — | — |
| UC-03 | Consulter les descriptions et les prix | Visiteur | — | — |
| UC-04 | Créer un compte | Visiteur | Clerk | — |
| UC-05 | Se connecter | Utilisateur | Clerk | — |
| UC-06 | Gérer le panier | Client | — | — |
| UC-07 | Consulter le récapitulatif de la commande | Client  | — | — |
| UC-08 | Passer une commande | Client  | Stripe, service de courriel | `<<include>>` UC-09 |
| UC-09 | Payer en ligne | Client  | Stripe | — |
| UC-10 | Consulter la confirmation et le reçu | Client  | Service de courriel | — |
| UC-11 | Consulter les commandes précédentes | Client  | — | — |
| UC-12 | Demander un remboursement | Client | — | — |
| UC-13 | Traiter une demande de remboursement | Administrateur | Stripe, service de courriel | — |
| UC-14 | Gérer les produits | Administrateur | — | — |
| UC-15 | Gérer les commandes | Administrateur | — | — |

**Généralisation :** Client et Administrateur sont des sortes d'Utilisateur et héritent de UC-05 « Se connecter ».

Le diagramme de cas d'utilisation est dans `docs/cas-d-utilisation.png`.

### 5.3 Description textuelle — UC-08 Passer une commande

| | |
|---|---|
| Acteur principal | Participant |
| Acteurs secondaires | Stripe, service de courriel |
| Préconditions | Le client est connecté. Le panier contient au moins un produit. Les quantités demandées sont disponibles. |
| Postconditions | La commande est enregistrée. Si le paiement est confirmé par Stripe, la commande passe au statut `PAID` et une confirmation est envoyée au client. |

*Scénario nominal*
1. Le client consulte son panier.
2. Il vérifie les produits et les quantités.
3. Le système calcule le sous-total, la TPS, la TVQ et le total.
4. Le client confirme sa commande.
5. Le système vérifie la disponibilité des produits et recalcule les montants côté serveur.
6. Le système crée une commande avec le statut `PENDING`.
7. Le client est redirigé vers Stripe Checkout pour effectuer le paiement.
8. Stripe traite le paiement.
9. Le serveur reçoit un webhook Stripe et vérifie sa signature.
10. Si le paiement est confirmé, le système met la commande au statut `PAID`.
11. Le service de courriel envoie une confirmation et un reçu au client.

**Scénarios alternatifs**
- **2a.** Un produit n'est plus disponible : le système informe le client et lui demande de modifier son panier.
- **5a.** Le prix ou le stock a changé : le système actualise le récapitulatif avant le paiement.
- **8a.** La carte est refusée : le client reçoit un message d'erreur et peut réessayer.
- **8b.** Le client quitte la page Stripe : la commande reste en attente de paiement.
- **9a.** La signature du webhook est invalide : le serveur rejette l'événement et ne confirme pas la commande.

### 5.4 Description textuelle — UC-09 Payer en ligne

| | |
|---|---|
| Acteur principal | Client |
| Acteurs secondaires | Stripe |
| Préconditions | Le client est connecté. Une commande existe avec le statut `PENDING`. Le montant total a été calculé par le serveur. |
| Postconditions | Si le paiement est réussi et confirmé par un webhook valide, le paiement passe au statut `SUCCEEDED` et la commande au statut `PAID`. En cas d'échec, la commande reste non payée. |

**Scénario nominal**
1. Le client accède à la page de paiement Stripe Checkout.
2. Il saisit ses informations de carte bancaire dans l'environnement sécurisé de Stripe.
3. Il confirme le paiement.
4. Stripe traite la transaction.
5. Stripe envoie un événement au serveur de MedoraSupply.
6. Le serveur vérifie la signature du webhook.
7. Le serveur vérifie que le paiement correspond à la commande.
8. Le système enregistre le paiement comme réussi.
9. Le système met à jour le statut de la commande à `PAID`.
10. Le client reçoit une confirmation du paiement.

**Scénarios alternatifs**
- **3a.** Le client annule le paiement : il retourne au site et la commande reste non payée.
- **4a.** La carte est refusée : Stripe indique que le paiement a échoué.
- **4b.** Une erreur technique survient : le client peut réessayer le paiement.
- **6a.** La signature du webhook est invalide : l'événement est rejeté.
- **7a.** Le montant ne correspond pas à celui de la commande : le système ne confirme pas le paiement.

### 5.4 Description textuelle — UC-10 Consulter la confirmation et le reçu

| | |
|---|---|
| Acteur principal | Client |
| Acteurs secondaires | Service de courriel |
| Préconditions | Le client est connecté et le paiement de sa commande a été confirmé par un webhook Stripe valide. |
| Postconditions | La confirmation de commande est affichée et le reçu est envoyé par courriel. |

**Scénario nominal**
1. Le client retourne sur MedoraSupply après le paiement.
2. Le système vérifie le statut de la commande dans la base de données.
3. Le système affiche la confirmation de commande.
4. La confirmation présente le numéro de commande, les produits, les quantités et le montant payé.
5. Le service de courriel envoie le reçu au client.

**Scénarios alternatifs**
- **2a.** Le paiement est encore en attente : le système affiche un message indiquant que le paiement est en cours de vérification.
- **2b.** Le paiement a échoué : le système affiche un message d'échec et propose de réessayer.
- **5a.** L'envoi du courriel échoue : la commande reste payée et le système conserve la possibilité de renvoyer le reçu.

### 5.4 Description textuelle — UC-12 Demander un remboursement

| | |
|---|---|
| Acteur principal | Client |
| Acteurs secondaires |  |
| Préconditions | Le client est connecté et possède une commande dont le paiement est confirmé. |
| Postconditions | Une demande de remboursement est enregistrée avec le statut `REQUESTED`. |

**Scénario nominal**
1. Le client consulte ses commandes précédentes.
2. Il sélectionne une commande déjà payée.
3. Il choisit l'option « Demander un remboursement ».
4. Il indique la raison de sa demande.
5. Le système enregistre la demande.
6. Le système affiche un message confirmant la réception de la demande.

**Scénarios alternatifs**
- **2a.** La commande n'est pas payée : le système refuse la demande.
- **2b.** La commande appartient à un autre client : le système refuse l'accès.
- **4a.** Les informations obligatoires sont manquantes : le système demande de compléter la demande.

### 5.4 Description textuelle — UC-13 Traiter une demande de remboursement

| | |
|---|---|
| Acteur principal | Administrateur |
| Acteurs secondaires | Stripe, service de courriel |
| Préconditions | L'administrateur est connecté et une demande de remboursement existe pour une commande payée. |
| Postconditions | La demande est acceptée ou refusée. Si elle est acceptée et que Stripe confirme le remboursement, le remboursement est enregistré et le client est informé. |

**Scénario nominal**
1. L'administrateur consulte les demandes de remboursement.
2. Il sélectionne une demande.
3. Il vérifie les informations de la commande et la raison du remboursement.
4. Il accepte la demande.
5. Le système transmet la demande de remboursement à Stripe.
6. Stripe traite le remboursement.
7. Le serveur reçoit et vérifie la confirmation de Stripe.
8. Le système met à jour le statut du remboursement à `COMPLETED`.
9. Le système met à jour le statut de la commande selon le remboursement effectué.
10. Le service de courriel informe le client.

**Scénarios alternatifs**
- **3a.** La demande ne respecte pas les conditions : l'administrateur la refuse.
- **5a.** Stripe rencontre une erreur : le remboursement reste en attente de traitement.
- **7a.** Le webhook reçu est invalide : le serveur rejette l'événement.
- **10a.** L'envoi du courriel échoue : le remboursement reste enregistré dans le système.


---

## 6. User stories

### 6.1 Backlog priorisé (MoSCoW)

Tailles : **S** (petite, moins d'une journée), **M** (moyenne, deux ou trois jours), **L** (grande, à découper si possible).

| ID | En tant que | Je veux… afin de… | Priorité | Taille |
|---|---|---|---|---|
| US-01 | Visiteur | consulter le catalogue de fournitures médicales, afin de voir les produits disponibles. | Must | S |
| US-02 | Visiteur | rechercher un produit, afin de le trouver rapidement. | Must | S |
| US-03 | Visiteur | créer un compte, afin de pouvoir effectuer des commandes. | Must | S |
| US-04 | Client | me connecter à mon compte, afin d'accéder à mes informations. | Must | M |
| US-05 | Client | consulter les descriptions et les prix des produits, afin de comparer les articles disponibles. | Must | S |
| US-06 | Client | ajouter, modifier ou retirer des produits de mon panier, afin de gérer ma commande. | Must | M |
| US-07 | Client | consulter le récapitulatif de ma commande, afin de vérifier les produits, les quantités, les prix et les taxes avant de payer. | Must | M |
| US-08 | Client | effectuer le paiement en ligne, afin de finaliser ma commande. | Must | M |
| US-09 | Client | recevoir une confirmation et un reçu après le paiement, afin de conserver une preuve de ma commande. | Must | L |
| US-10 | Client | réessayer le paiement si ma transaction échoue, afin de finaliser ma commande. | Must | M |
| US-11 | Client | consulter mes commandes précédentes, afin de retrouver les détails de mes achats. | Should | M |
| US-12 | Client | demander un remboursement pour une commande déjà payée, afin de signaler un problème avec ma commande. | Should | M |
| US-13 | Administrateur | consulter et traiter les demandes de remboursement, afin d'accepter ou de refuser les demandes. | Could | M |
| US-14 | Administrateur | ajouter, modifier et supprimer des produits, afin de maintenir le catalogue à jour. | Should | M |
| US-15 | Administrateur | consulter et gérer les commandes, afin d'assurer le suivi des achats. | Should | M |



### 6.2 Critères d'acceptation

**US-01 — Consulter le catalogue de fournitures médicales**

1. **Étant donné** que je suis un visiteur, **quand** j'ouvre le catalogue, **alors** je vois les produits disponibles avec leur nom, leur image et leur prix.
2. **Étant donné** qu'un produit est indisponible, **quand** je consulte le catalogue, **alors** son état d'indisponibilité est clairement affiché.

**US-02 — Rechercher un produit**

1. **Étant donné** que je suis sur le catalogue, **quand** je saisis le nom d'un produit dans la barre de recherche, **alors** le système affiche les produits correspondants.
2. **Étant donné** qu'aucun produit ne correspond à ma recherche, **quand** je lance la recherche, **alors** le système affiche un message indiquant qu'aucun résultat n'a été trouvé.

**US-03 — Créer un compte**

1. **Étant donné** que je suis un visiteur, **quand** je remplis les informations obligatoires et valide mon inscription, **alors** mon compte est créé avec succès.
2. **Étant donné** que je saisis une adresse courriel déjà utilisée, **quand** je valide mon inscription, **alors** le système affiche un message d'erreur.
3. **Étant donné** que je laisse un champ obligatoire vide, **quand** je valide mon inscription, **alors** le système m'indique les informations manquantes.

**US-04 — Me connecter à mon compte**

1. **Étant donné** que je possède un compte, **quand** je saisis mon adresse courriel et mon mot de passe valides, **alors** je suis connecté à mon compte.
2. **Étant donné** que je saisis des informations incorrectes, **quand** je tente de me connecter, **alors** un message d'erreur s'affiche et je ne suis pas connecté.

**US-05 — Consulter les descriptions et les prix des produits**

1. **Étant donné** que je consulte le catalogue, **quand** je sélectionne un produit, **alors** je vois sa description, son prix et son format de vente.
2. **Étant donné** qu'un produit possède plusieurs tarifs selon la quantité, **quand** je consulte ses informations, **alors** je vois les prix correspondant aux quantités proposées.

**US-06 — Ajouter, modifier ou retirer des produits de mon panier**

1. **Étant donné** que je consulte un produit disponible, **quand** je sélectionne une quantité et l'ajoute au panier, **alors** le produit apparaît dans mon panier.
2. **Étant donné** qu'un produit se trouve dans mon panier, **quand** je modifie sa quantité, **alors** le système recalcule le montant correspondant.
3. **Étant donné** qu'un produit se trouve dans mon panier, **quand** je le supprime, **alors** il disparaît du panier.
4. **Étant donné** que la quantité demandée dépasse le stock disponible, **quand** je tente de l'ajouter au panier, **alors** le système affiche un message d'erreur.

**US-07 — Consulter le récapitulatif de ma commande**

1. **Étant donné** que mon panier contient des produits, **quand** j'ouvre le récapitulatif, **alors** je vois les produits, les quantités et les prix correspondants.
2. **Étant donné** un produit dont le prix est de 12,99$, **quand** le système calcule le récapitulatif, **alors** je vois la TPS de 0,65$, la TVQ de 1,30$ et un total de 14,94$.
3. **Étant donné** que mon panier est vide, **quand** j'ouvre le récapitulatif, **alors** le système affiche un message indiquant que mon panier est vide.

**US-08 — Effectuer le paiement en ligne**

1. **Étant donné** que je suis connecté et que mon panier contient des produits disponibles, **quand** je confirme ma commande et paie avec une carte valide, **alors** Stripe traite le paiement.
2. **Étant donné** qu'un paiement est réussi, **quand** le serveur reçoit et vérifie un webhook Stripe valide, **alors** la commande passe au statut `PAID`.
3. **Étant donné** que le paiement est refusé, **quand** Stripe signale l'échec de la transaction, **alors** la commande reste non payée.
4. **Étant donné** que je quitte la page Stripe avant de terminer le paiement, **quand** je retourne sur MedoraSupply, **alors** la commande n'est pas considérée comme payée.

**US-09 — Recevoir une confirmation et un reçu après le paiement**

1. **Étant donné** une commande payée et confirmée par un webhook valide, **quand** le système termine le traitement du paiement, **alors** une confirmation de commande est affichée.
2. **Étant donné** que mon paiement est confirmé, **quand** le service de courriel traite ma commande, **alors** je reçois un reçu contenant le numéro de commande, les produits, les quantités, la TPS, la TVQ et le total payé.
3. **Étant donné** que le même webhook est reçu plusieurs fois, **quand** le serveur le traite, **alors** un seul traitement de confirmation est effectué et un seul reçu est envoyé.

**US-10 — Réessayer le paiement si ma transaction échoue**

1. **Étant donné** que mon paiement a échoué, **quand** je consulte ma commande, **alors** je vois un message indiquant que le paiement n'a pas été accepté.
2. **Étant donné** que mon premier paiement a échoué, **quand** je réessaie avec une carte valide, **alors** Stripe traite une nouvelle tentative de paiement.
3. **Étant donné** que ma nouvelle tentative échoue également, **quand** Stripe retourne un échec, **alors** la commande reste non payée.

**US-11 — Consulter mes commandes précédentes**

1. **Étant donné** que je suis connecté et que j'ai déjà effectué des commandes, **quand** j'ouvre la section « Mes commandes », **alors** je vois la liste de mes commandes avec leur numéro, leur date, leur montant et leur statut.
2. **Étant donné** que je n'ai effectué aucune commande, **quand** j'ouvre cette section, **alors** le système affiche un message indiquant qu'aucune commande n'est disponible.
3. **Étant donné** que je consulte mes commandes, **quand** je tente d'accéder à une commande appartenant à un autre client, **alors** le système refuse l'accès.

**US-12 — Demander un remboursement**

1. **Étant donné** que je possède une commande déjà payée, **quand** je sélectionne cette commande et soumets une demande de remboursement, **alors** le système enregistre ma demande avec le statut `REQUESTED`.
2. **Étant donné** que ma commande n'est pas encore payée, **quand** je tente de demander un remboursement, **alors** le système refuse la demande.
3. **Étant donné** que ma demande est enregistrée, **quand** je consulte son état, **alors** je vois son statut de traitement.

**US-13 — Consulter et traiter les demandes de remboursement**

1. **Étant donné** que je suis administrateur et qu'une demande existe, **quand** j'ouvre la section des remboursements, **alors** je vois les demandes reçues et leurs informations.
2. **Étant donné** que je consulte une demande, **quand** je l'accepte, **alors** le système transmet le remboursement à Stripe.
3. **Étant donné** que je consulte une demande, **quand** je la refuse, **alors** son statut passe à `REJECTED` et le client est informé de la décision.
4. **Étant donné** que Stripe confirme le remboursement, **quand** le serveur reçoit un webhook valide, **alors** le remboursement passe au statut `COMPLETED`.
5. **Étant donné** que Stripe rencontre une erreur pendant le remboursement, **quand** le serveur reçoit l'information d'échec, **alors** le remboursement n'est pas marqué comme terminé.

**US-14 — Ajouter, modifier et supprimer des produits**

1. **Étant donné** que je suis administrateur, **quand** je remplis les informations obligatoires d'un produit et l'enregistre, **alors** le produit est ajouté au catalogue.
2. **Étant donné** qu'un produit existe, **quand** je modifie ses informations et enregistre les changements, **alors** le catalogue affiche les nouvelles informations.
3. **Étant donné** qu'un produit existe, **quand** je demande sa suppression, **alors** le système applique les règles de suppression sans supprimer les informations des commandes précédentes.

**US-15 — Consulter et gérer les commandes**

1. **Étant donné** que je suis administrateur, **quand** j'ouvre la section des commandes, **alors** je vois les commandes enregistrées avec leur numéro, leur date, leur montant et leur statut.
2. **Étant donné** que je sélectionne une commande, **quand** j'ouvre ses détails, **alors** je vois les produits commandés, les quantités et les informations du paiement.
3. **Étant donné** que je ne suis pas administrateur, **quand** je tente d'accéder à la gestion des commandes, **alors** le système refuse l'accès.



---

## 7. Règles métier

| ID | Règle | Mise en œuvre |
|---|---|---|
| RM-01 | Un client doit posséder un compte et être connecté pour passer une commande. | Clerk et contrôle d'accès |
| RM-02 | Un produit ne peut pas être ajouté au panier si la quantité demandée n'est pas disponible en stock. | Vérification du stock côté serveur |
| RM-03 | Les quantités commandées doivent respecter les formats de vente proposés pour chaque produit (boîte, lot, paquet, etc.). | Validation serveur |
| RM-04 | Le prix d'un produit doit être affiché clairement avant l'achat. | Affichage dans le catalogue |
| RM-05 | Les prix de gros peuvent varier selon la quantité commandée. Le système doit appliquer le tarif correspondant à la quantité sélectionnée. | Gestion des prix par quantité |
| RM-06 | Le sous-total, la TPS (5 %) et la TVQ (9,975 %) doivent être affichés séparément avant le paiement. | Calcul des taxes côté serveur |
| RM-07 | Le prix et le nom des produits sont copiés dans les lignes de commande au moment de l'achat et ne changent plus, même si le catalogue est modifié par la suite. | OrderItem (copie des données) |
| RM-08 | Le prix et les taxes de la commande doivent être recalculés côté serveur à partir des données enregistrées. Aucun montant envoyé par le navigateur ne doit être considéré comme fiable. | Calcul côté serveur |
| RM-09 | Tous les montants doivent être enregistrés en cents (Int) afin d'éviter les erreurs liées aux nombres décimaux. | Modèle de données Prisma |
| RM-10 | Une commande est créée avec le statut `PENDING` avant le traitement du paiement. | Gestion du statut Order |
| RM-11 | Une commande est considérée comme payée uniquement lorsque Stripe confirme le paiement par un webhook dont la signature est valide. | Route Handler Stripe Webhook |
| RM-12 | Si un paiement est refusé ou échoue, la commande ne doit pas être considérée comme payée. | Vérification du statut du paiement |
| RM-13 | Un même événement Stripe (webhook) ne doit être traité qu'une seule fois, même si Stripe l'envoie plusieurs fois. | Table `WebhookEvent` et vérification de l'identifiant |
| RM-14 | Un client peut consulter uniquement ses propres commandes et ses informations personnelles. | Contrôle d'accès côté serveur |
| RM-15 | Un administrateur peut ajouter, modifier et supprimer des produits du catalogue. | Gestion du catalogue |
| RM-16 | Un administrateur peut consulter et gérer les commandes des clients. | Contrôle d'accès ADMIN |
| RM-17 | Un client peut demander un remboursement uniquement pour une commande dont le paiement a été confirmé. | Validation côté serveur |
| RM-18 | Toute demande de remboursement doit être vérifiée et approuvée par un administrateur avant son traitement. | Gestion des demandes de remboursement |
| RM-19 | Un remboursement approuvé doit être effectué sur le moyen de paiement initial à l'aide de Stripe. | Stripe Refund API |
| RM-20 | Le statut de la commande doit être mis à jour après la confirmation du remboursement. | Gestion des statuts Order et Refund |
| RM-21 | Le stock doit être mis à jour après la confirmation du paiement afin d'éviter de vendre des quantités indisponibles. | Mise à jour du stock côté serveur |
| RM-22 | Un produit supprimé ou désactivé ne peut plus être ajouté à une nouvelle commande. Les anciennes commandes doivent conserver les informations du produit acheté. | Gestion du catalogue et conservation des commandes |
| RM-23 | Un client doit recevoir une confirmation par courriel après la confirmation de sa commande. | Service de courriel |
| RM-24 | Les données complètes des cartes bancaires ne doivent jamais être enregistrées dans la base de données MedoraSupply. | Stripe Checkout |

---

## 8. Exigences non fonctionnelles

| ID | Catégorie | Exigence mesurable |
|---|---|---|
| ENF-01 | Sécurité | Les données complètes des cartes bancaires ne sont jamais enregistrées dans la base de données MedoraSupply. Les paiements sont effectués par Stripe Checkout. |
| ENF-02 | Sécurité | Toutes les communications entre le navigateur et le serveur utilisent HTTPS. Les clés secrètes sont conservées dans des variables d'environnement et ne sont jamais déposées dans Git. |
| ENF-03 | Sécurité | Les rôles CLIENT et ADMIN sont vérifiés côté serveur à chaque action sensible. Un client ne peut consulter ni modifier les commandes ou les renseignements personnels d'un autre client. |
| ENF-04 | Sécurité | Les opérations sensibles, comme le paiement et le remboursement, doivent être protégées contre les requêtes non autorisées et les tentatives répétées. |
| ENF-05 | Confidentialité (Loi 25) | La plateforme collecte uniquement les renseignements personnels nécessaires à la création du compte, au traitement des commandes et au service à la clientèle. Un avis de confidentialité est présenté au moment de la collecte. |
| ENF-06 | Confidentialité (Loi 25) | Les renseignements personnels sont conservés uniquement pendant la durée nécessaire aux finalités prévues. Une procédure de suppression ou d'anonymisation est prévue lorsque leur conservation n'est plus nécessaire, sous réserve des obligations légales. |
| ENF-07 | Performance | Les pages du catalogue et du récapitulatif de commande doivent s'afficher en moins de 2 secondes dans les conditions de test définies par l'équipe. |
| ENF-08 | Fiabilité | Une commande est marquée comme payée uniquement après la réception et la validation d'un webhook Stripe signé. Le traitement du webhook doit répondre en moins de 5 secondes. |
| ENF-09 | Fiabilité | Le système doit empêcher les doubles commandes et les doubles traitements de paiement, même lorsque Stripe envoie plusieurs fois le même événement. |
| ENF-10 | Accessibilité | Les formulaires et les principales fonctionnalités sont utilisables au clavier. Les contrastes visuels visent le niveau AA des WCAG 2.1. |
| ENF-11 | Compatibilité | La plateforme fonctionne sur les deux dernières versions de Chrome, Firefox, Safari et Edge, sur ordinateur, tablette et téléphone. |
| ENF-12 | Maintenabilité | Les calculs de prix, de prix de gros et de taxes sont couverts par des tests unitaires. Le parcours d'achat et la confirmation du paiement sont couverts par au moins un test de bout en bout. |
| ENF-13 | Intégrité des données | Les mises à jour du stock et la création des commandes doivent être effectuées de manière cohérente, même lorsque plusieurs clients commandent simultanément. |

---

## 9. Modèle de données

Le diagramme de classes complet est dans `docs/diagramme-de-classe.png`.

### 9.1 Classes

| Classe | Attributs |
|---|---|
| User | id, clerkId, name, email, role (Role), deletedAt? |
| Product | id, name, description, category (ProductCategory), priceCents, saleFormat, stock, imageUrl?, isActive |
| ProductPriceTier | id, productId, minQuantite, maxQuantite?, unitPriceCents |
| ProductQuantityOption | id, productId, quantite |
| Panier | id, userId |
| PanierItem | id, panierId, productId, quantite |
| Order | id, userId, status (OrderStatus), subtotalCents, tpsCents, tvqCents, totalCents, receiptSentAt |
| OrderItem | id, orderId, productId, quantite, unitPriceCents, productName, saleFormat |
| Payment | id, orderId, status (PaymentStatus), amountCents, stripeSessionId?, stripePaymentIntentId? |
| Refund | id, orderId, amountCents, status (RefundStatus), raison, stripeRefundId? |
| WebhookEvent | id, stripeEventId, type, receivedAt |


### 9.2 Relations

| Relation | Multiplicités |
|---|---|
| User passe Order | 1 — 0..* |
| User possede Panier | 1 — 1 |
| Panier contient PanierItem | 1 — 0..*  |
| PanierItem concerne Product| 0..* — 1 |
| Product propose ProductPriceTier | 1 — 0..* | 
| Product propose ProductQuantityOption | 1 — 0..* |
| Order contient OrderItem | 1 — 1..* |
| OrderItem concerne Product | 0..* — 0..1 |
| Product concerne OrderItem | 1 — 0..* |
| Order possede Payment | 1 — 0..* |
| Order recoit Refund | 1 — 0..* |

### 9.3 Énumérations

| Énumération | Valeurs |
|---|---|
| Role | CLIENT, ADMIN |
| OrderStatus | PENDING, PAID, CANCELED, REFUNDED |
| PaymentStatus | PENDING, SUCCEEDED, FAILED |
| RefundStatus | REQUESTED, APPROVED, REJECTED, COMPLETED |
| ProductCategory | PROTECTION, DESINFECTION, SOINS_ET_PANSEMENTS EQUIPEMENT |


### 9.4 Choix de modélisation

- **Montants en cents** (`Int`) partout : aucun nombre à virgule pour l'argent.
- **Gestion des rôles** : les clients et les administrateurs sont représentés par la classe `User`. Le champ `role` permet de distinguer les deux types d'utilisateurs (`CLIENT` et `ADMIN`).
- **Prix selon les quantités** : la classe `ProductPriceTier` permet de définir différents tarifs pour un même produit selon la quantité commandée. Cela permet de proposer des prix de gros.
- **Gestion du panier** : les classes `Panier` et `PanierItem` sont séparées de `Order` et `OrderItem`. Le panier permet au client de préparer et de modifier ses achats avant de confirmer sa commande.
- **Snapshot des produits** : `OrderItem` conserve le nom du produit et son prix unitaire au moment de l'achat. Ainsi, une modification ultérieure du catalogue ne change pas les anciennes commandes.
- **Relation Order–OrderItem** : une commande contient une ou plusieurs lignes de produits. Chaque ligne conserve la quantité, le nom du produit et le prix payé.
- **Séparation du paiement** : la classe `Payment` est séparée de `Order` afin de permettre plusieurs tentatives de paiement pour une même commande, notamment lorsqu'une transaction échoue.
- **Gestion des remboursements** : la classe `Refund` permet d'enregistrer les demandes de remboursement, leur montant, leur raison et leur statut. Un remboursement doit être approuvé par un administrateur avant son traitement par Stripe.
- **Identifiants Stripe** : les identifiants de session de paiement, de PaymentIntent et de remboursement sont conservés afin de faire le lien entre la base de données MedoraSupply et Stripe.
- **Gestion des webhooks** : la classe `WebhookEvent` conserve les identifiants et les types des événements reçus de Stripe. Elle permet d'éviter le traitement plusieurs fois d'un même événement.
- **Disponibilité des produits** : le champ `stock` de la classe `Product` permet de vérifier les quantités disponibles avant de confirmer une commande.
- **Suppression des produits** : le champ `isActive` permet de désactiver un produit sans supprimer son historique dans les anciennes commandes.

---

## 10. Diagrammes de séquence

### 10.1 Achat d’un produit (paiement unique)

Le diagramme de séquence pour achat d’un produit est dans `docs/diagramme-de-sequence-10.1.png`.

### 10.2 Demande et traitement d’un remboursement

Le diagramme de séquence pour demande et traitement d’un remboursement est dans `docs/diagramme-de-sequence-10.2.png`.

---

## 11. Maquettes

Maquettes pas fait a cause de manque de temps.

### 11.1 Catalogue de fournitures médicales

- Titre : « Nos fournitures médicales ».
- Affichage des produits sous forme de cartes avec une image, un nom, une description et un prix.
- Catégories : Gants médicaux, masques médicaux, bandages adhésifs, désinfectants et autres fournitures.
- Affichage du prix de base et des prix selon les quantités commandées.
- Affichage du stock disponible.
- Bouton « Voir les détails » pour chaque produit.
- Barre de recherche pour trouver rapidement un produit.
- Bouton « Ajouter au panier ».

### 11.2 Détails du produit et sélection des quantités

- Titre du produit, image et description.
- Affichage du format de vente (ex. : boîte de 100 gants).
- Affichage des prix selon les quantités :
  - 1 boîte : 12,99 $
  - 2 boîtes : prix correspondant au tarif applicable.
  - 5 boîtes : prix correspondant au tarif applicable.
  - 10 boîtes : prix correspondant au tarif applicable.
- Sélecteur de quantité (− / +).
- Affichage du prix unitaire selon la quantité sélectionnée.
- Affichage du sous-total.
- Indication du stock disponible.
- Bouton « Ajouter au panier ».

### 11.3 Panier et récapitulatif de commande

- Titre : « Mon panier ».
- Liste des produits sélectionnés avec leur image, nom, prix unitaire et quantité.
- Possibilité de modifier les quantités ou de retirer un produit.
- Affichage du sous-total.
- Affichage des taxes :
  - TPS (5 %).
  - TVQ (9,975 %).
- Affichage du montant total avant le paiement.
- Bouton « Passer à la commande ».

### 11.4 Paiement (Stripe Checkout)

- Redirection vers la page sécurisée hébergée par Stripe.
- Nom de la boutique : « MedoraSupply ».
- Affichage du montant total à payer.
- Champs de paiement sécurisés :
  - Adresse courriel.
  - Numéro de carte.
  - Date d'expiration.
  - CVC.
- Bouton « Payer ».
- Possibilité d'utiliser une autre carte en cas d'échec.
- Les données complètes de carte ne sont jamais enregistrées dans la base de données MedoraSupply.

### 11.5 Confirmation de commande

- Icône de confirmation verte.
- Message : « Merci pour votre commande ! »
- Affichage du numéro de commande.
- Affichage de la date de commande.
- Liste des produits commandés et de leurs quantités.
- Affichage du sous-total, de la TPS, de la TVQ et du montant total payé.
- Mention : « Votre reçu a été envoyé par courriel ».
- Bouton « Consulter mes commandes ».
- Bouton « Retourner au catalogue ».

### 11.6 États d'erreur et états vides

| État | Ce qui est affiché | Lien |
|---|---|---|
| Produit indisponible | Message indiquant que le produit n'est plus disponible. | RM-02 |
| Quantité supérieure au stock | Message indiquant la quantité maximale disponible. | RM-02 |
| Panier vide | « Votre panier est vide » avec un lien vers le catalogue. | US-06 |
| Carte refusée | Message d'erreur indiquant que le paiement a échoué et proposant de réessayer. | US-10 |
| Paiement abandonné | « Votre paiement n'a pas été finalisé. Vous pouvez retourner à votre panier. » | UC-08 |
| Paiement confirmé | Message de confirmation avec le numéro de commande et le montant payé. | US-09 |
| Commandes vides | « Vous n'avez pas encore passé de commande » avec un lien vers le catalogue. | US-11 |
| Demande de remboursement envoyée | Message confirmant que la demande a été transmise à l'administrateur. | US-12 |
| Remboursement refusé | Message indiquant que la demande de remboursement a été refusée. | US-13 |
| Remboursement effectué | Message confirmant le remboursement sur le moyen de paiement initial. | US-13 |

### 11.7 Interface administrateur

- Tableau de bord présentant les commandes et les produits.
- Gestion du catalogue : ajouter, modifier et supprimer des produits.
- Gestion des prix selon les quantités.
- Consultation des stocks disponibles.
- Consultation des commandes des clients.
- Consultation des demandes de remboursement.
- Possibilité d'accepter ou de refuser une demande de remboursement.
- Affichage du statut des commandes et des paiements.

---

## 12. Planification

### 12.1 Jalons


| Semaine | Objectif de l'équipe | Livrable |
|---|---|---|
| 3 | Définition des besoins, rédaction du cahier des charges, schéma Prisma, première migration, données de départ et journal IA. | **Lab 1 — Cahier des charges v1.0** |
| 4 | Authentification avec Clerk, gestion des rôles CLIENT et ADMIN et création du catalogue de produits. | Catalogue fonctionnel |
| 5 | Développement du back-end et du panier, gestion des quantités, prix selon les volumes et calcul du sous-total. | **Lab 2 — Back-end et panier** |
| 7 | Calcul de la TPS et de la TVQ, affichage du récapitulatif de commande et intégration de Stripe Checkout. | Début de l'intégration des paiements |
| 8 | Gestion des paiements, intégration des webhooks Stripe, confirmation des commandes et envoi des reçus par courriel. | **Lab 3 — Intégration Stripe** |
| 9 | Gestion des commandes, demandes de remboursement et interface administrateur. | Gestion des commandes et remboursements |
| 10 | Tests, correction des erreurs, vérification de la sécurité et amélioration de l'interface responsive. | Version testée |
| 11 | Finalisation du projet, déploiement et préparation de la démonstration. | Présentation finale |

### 12.2 Rôles dans l'équipe

| Membre | Rôle principal | Responsabilités |
|---|---|---|
| Toleen Msabeh | Développement back-end et paiements | Modèle de données Prisma, gestion des commandes, calcul des prix et des taxes, intégration Stripe, webhooks et remboursements. |
| Unaiza Bhatti | Développement front-end et catalogue | interfaces Next.js, authentification, catalogue de produits, détails des produits, panier et interface administrateur. |


### 12.3 Matrice de traçabilité

| Story | Cas d'utilisation | Règles métier | Vérification |
|---|---|---|---|
| US-01 | UC-01 | RM-03 | Vérifier que les produits disponibles apparaissent dans le catalogue avec leur nom et leur prix. |
| US-02 | UC-02 | RM-03 | Rechercher un produit par son nom et vérifier les résultats. |
| US-03 | UC-04 | RM-11 | Vérifier qu'un visiteur peut créer un compte avec Clerk. |
| US-04 | UC-05 | RM-11 | Vérifier qu'un utilisateur peut se connecter à son compte. |
| US-05 | UC-03 | RM-03 | Vérifier que les descriptions et les prix des produits sont affichés correctement. |
| US-06 | UC-06 | RM-02 | Ajouter, modifier et retirer des produits du panier. Vérifier les quantités disponibles. |
| US-07 | UC-07 | RM-04, RM-12, RM-13 | Vérifier le sous-total, la TPS, la TVQ et le total avant le paiement. |
| US-08 | UC-08, UC-09 | RM-04, RM-05, RM-12, RM-13, RM-14 | Effectuer un paiement de test avec Stripe et vérifier que la commande est marquée comme payée uniquement après confirmation. |
| US-09 | UC-10 | RM-05, RM-10, RM-14 | Vérifier qu'un reçu est envoyé après un paiement confirmé et qu'un webhook reçu deux fois ne génère pas deux reçus. |
| US-10 | UC-09 | RM-06 | Simuler un paiement refusé et vérifier que le client peut réessayer sans que la commande soit marquée comme payée. |
| US-11 | UC-11 | — | Vérifier que le client peut consulter ses commandes précédentes. |
| US-12 | UC-12 | RM-09 | Vérifier qu'un client peut demander un remboursement pour une commande payée. |
| US-13 | UC-13 | RM-09 | Vérifier que l'administrateur peut accepter ou refuser une demande et que le remboursement accepté est traité par Stripe. |
| US-14 | UC-14 | RM-07 | Ajouter, modifier et supprimer un produit en tant qu'administrateur. |
| US-15 | UC-15 | RM-08 | Vérifier que l'administrateur peut consulter et gérer les commandes. |

---

## 13. Journal d'utilisation de l'IA

Le journal est tenu dans `docs/journal-ia.md`.
