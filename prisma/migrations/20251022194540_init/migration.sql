-- AlterTable
ALTER TABLE "businesses" ADD COLUMN     "isShopifyConnected" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "shopifyAccessToken" TEXT,
ADD COLUMN     "shopifyConnectedAt" TIMESTAMP(3),
ADD COLUMN     "shopifyStoreName" TEXT,
ADD COLUMN     "shopifyStoreUrl" TEXT;
