/*
  Warnings:

  - You are about to drop the `ProductPriceTier` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `ProductQuantityOption` table. If the table is not empty, all the data it contains will be lost.

*/
-- AlterEnum
ALTER TYPE "ProductCategory" ADD VALUE 'INJECTION';

-- AlterEnum
ALTER TYPE "RefundStatus" ADD VALUE 'FAILED';

-- DropForeignKey
ALTER TABLE "ProductPriceTier" DROP CONSTRAINT "ProductPriceTier_productId_fkey";

-- DropForeignKey
ALTER TABLE "ProductQuantityOption" DROP CONSTRAINT "ProductQuantityOption_productId_fkey";

-- DropTable
DROP TABLE "ProductPriceTier";

-- DropTable
DROP TABLE "ProductQuantityOption";
