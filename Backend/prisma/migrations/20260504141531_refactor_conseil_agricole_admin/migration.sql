/*
  Warnings:

  - You are about to drop the column `producteurId` on the `ConseilAgricole` table. All the data in the column will be lost.
  - Added the required column `adminId` to the `ConseilAgricole` table without a default value. This is not possible if the table is not empty.
  - Added the required column `titre` to the `ConseilAgricole` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE "ConseilAgricole" DROP CONSTRAINT "ConseilAgricole_producteurId_fkey";

-- AlterTable
ALTER TABLE "ConseilAgricole" DROP COLUMN "producteurId",
ADD COLUMN     "adminId" INTEGER NOT NULL,
ADD COLUMN     "titre" TEXT NOT NULL;

-- AddForeignKey
ALTER TABLE "ConseilAgricole" ADD CONSTRAINT "ConseilAgricole_adminId_fkey" FOREIGN KEY ("adminId") REFERENCES "Admin"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
