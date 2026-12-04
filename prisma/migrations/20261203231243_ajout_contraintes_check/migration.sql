-- Contraintes CHECK (non gérées par Prisma : écrites à la main)

-- RM-02 / ENF-13 : le stock ne peut jamais être négatif
ALTER TABLE "Product"
  ADD CONSTRAINT "Product_stock_check" CHECK ("stock" >= 0);

-- RM-09 : le prix unitaire est toujours positif
ALTER TABLE "Product"
  ADD CONSTRAINT "Product_priceCents_check" CHECK ("priceCents" > 0);

-- RM-03 : la quantité est libre mais au moins 1
ALTER TABLE "PanierItem"
  ADD CONSTRAINT "PanierItem_quantite_check" CHECK ("quantite" > 0);

ALTER TABLE "OrderItem"
  ADD CONSTRAINT "OrderItem_quantite_check" CHECK ("quantite" > 0);

-- RM-06 / RM-08 : le total = sous-total + TPS + TVQ
ALTER TABLE "Order"
  ADD CONSTRAINT "Order_total_check"
  CHECK ("totalCents" = "subtotalCents" + "tpsCents" + "tvqCents");
