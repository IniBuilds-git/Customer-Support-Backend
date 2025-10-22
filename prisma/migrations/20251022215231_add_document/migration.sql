/*
  Warnings:

  - You are about to drop the column `path` on the `documents` table. All the data in the column will be lost.
  - You are about to drop the column `size` on the `documents` table. All the data in the column will be lost.
  - You are about to drop the column `type` on the `documents` table. All the data in the column will be lost.
  - You are about to drop the column `userId` on the `documents` table. All the data in the column will be lost.
  - Added the required column `businessId` to the `documents` table without a default value. This is not possible if the table is not empty.
  - Added the required column `fileSize` to the `documents` table without a default value. This is not possible if the table is not empty.
  - Added the required column `updatedAt` to the `documents` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE "public"."documents" DROP CONSTRAINT "documents_userId_fkey";

-- DropIndex
DROP INDEX "public"."documents_userId_idx";

-- AlterTable
ALTER TABLE "documents" DROP COLUMN "path",
DROP COLUMN "size",
DROP COLUMN "type",
DROP COLUMN "userId",
ADD COLUMN     "businessId" TEXT NOT NULL,
ADD COLUMN     "content" TEXT,
ADD COLUMN     "filePath" TEXT,
ADD COLUMN     "fileSize" INTEGER NOT NULL,
ADD COLUMN     "isProcessed" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "s3Key" TEXT,
ADD COLUMN     "updatedAt" TIMESTAMP(3) NOT NULL;

-- AddForeignKey
ALTER TABLE "documents" ADD CONSTRAINT "documents_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "businesses"("id") ON DELETE CASCADE ON UPDATE CASCADE;
