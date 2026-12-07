# Diagramme conceptuel des données — MedoraSupply

Source : `docs/cahier-des-charges.md`, section 9 (classes, relations, énumérations).
Tous les montants sont en **cents** (`Int`) — RM-09.

```mermaid
classDiagram
    direction LR

    %% ---------- Énumérations ----------
    class Role {
        <<enumeration>>
        CLIENT
        ADMIN
    }
    class ProductCategory {
        <<enumeration>>
        PROTECTION
        DESINFECTION
        SOINS_ET_PANSEMENTS
        INJECTION
        EQUIPEMENT
    }
    class OrderStatus {
        <<enumeration>>
        PENDING
        PAID
        CANCELED
        REFUNDED
    }
    class PaymentStatus {
        <<enumeration>>
        PENDING
        SUCCEEDED
        FAILED
    }
    class RefundStatus {
        <<enumeration>>
        REQUESTED
        APPROVED
        REJECTED
        COMPLETED
        FAILED
    }

    %% ---------- Classes ----------
    class User {
        +String id
        +String clerkId
        +String name
        +String email
        +Role role
        +DateTime deletedAt?
    }
    class Product {
        +String id
        +String name
        +String description
        +ProductCategory category
        +Int priceCents
        +String saleFormat
        +Int stock
        +String imageUrl?
        +Boolean isActive
    }
    class Panier {
        +String id
        +String userId
    }
    class PanierItem {
        +String id
        +String panierId
        +String productId
        +Int quantite
    }
    class Order {
        +String id
        +String userId
        +OrderStatus status
        +Int subtotalCents
        +Int tpsCents
        +Int tvqCents
        +Int totalCents
        +DateTime reservedUntil?
        +String stripeSessionId?
        +DateTime receiptSentAt?
    }
    class OrderItem {
        +String id
        +String orderId
        +String productId?
        +Int quantite
        +Int unitPriceCents
        +String productName
        +String saleFormat
    }
    class Payment {
        +String id
        +String orderId
        +PaymentStatus status
        +Int amountCents
        +String stripeSessionId?
        +String stripePaymentIntentId?
    }
    class Refund {
        +String id
        +String orderId
        +Int amountCents
        +RefundStatus status
        +String raison
        +String stripeRefundId?
    }
    class WebhookEvent {
        +String id
        +String stripeEventId
        +String type
        +DateTime receivedAt
    }

    %% ---------- Relations ----------
    User "1" --> "0..*" Order : passe
    User "1" --> "0..1" Panier : possède
    Panier "1" *-- "0..*" PanierItem : contient
    PanierItem "0..*" --> "1" Product : concerne
    Order "1" *-- "1..*" OrderItem : contient
    OrderItem "0..*" --> "0..1" Product : concerne
    Order "1" --> "0..*" Payment : possède
    Order "1" --> "0..*" Refund : reçoit

    %% ---------- Utilisation des énumérations ----------
    User ..> Role
    Product ..> ProductCategory
    Order ..> OrderStatus
    Payment ..> PaymentStatus
    Refund ..> RefundStatus
```

## Notes de modélisation

- **Composition (`*--`)** : les lignes (`PanierItem`, `OrderItem`) n'existent pas sans leur parent.
- **Prix (RM-05)** : `Product.priceCents` est le prix d'une unité de vente. Le client choisit librement la quantité ; montant d'une ligne = `priceCents` × `quantite`. Seule limite : le stock (RM-02).
- **Snapshot (RM-07)** : `OrderItem` copie `productName`, `unitPriceCents` et `saleFormat` au moment de l'achat. `productId` est optionnel (`0..1`) : la ligne de commande reste valide même si le produit est supprimé.
- **Panier (1 — 0..1)** : au plus un panier par utilisateur.
- **Paiements multiples** : `Payment` est séparé de `Order` pour permettre plusieurs tentatives (US-10). `Order.stripeSessionId` (unique) garde la session Stripe de la commande ; chaque `Payment` garde la session de sa tentative (historique).
- **Réservation (RM-21)** : `Order.reservedUntil` indique jusqu'à quand le stock d'une commande `PENDING` est réservé (30 minutes).
- **Idempotence (RM-13)** : `WebhookEvent.stripeEventId` est unique ; un événement déjà enregistré n'est pas retraité. Cette classe n'a pas de relation avec les autres.
- **Désactivation (RM-22)** : `Product.isActive` permet de retirer un produit du catalogue sans perdre l'historique.
- **Loi 25 (ENF-06)** : `User.deletedAt` permet l'anonymisation d'un compte.
