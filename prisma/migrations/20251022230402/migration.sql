/*
  Warnings:

  - You are about to drop the column `content` on the `documents` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "documents" DROP COLUMN "content",
ADD COLUMN     "cloudinaryBytes" INTEGER,
ADD COLUMN     "cloudinaryFormat" TEXT,
ADD COLUMN     "cloudinaryPublicId" TEXT,
ADD COLUMN     "cloudinaryResourceType" TEXT,
ADD COLUMN     "cloudinaryUrl" TEXT;
