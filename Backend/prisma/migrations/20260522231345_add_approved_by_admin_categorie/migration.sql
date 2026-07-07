-- DropForeignKey
ALTER TABLE "MouvementPortefeuille" DROP CONSTRAINT "MouvementPortefeuille_portefeuilleId_fkey";

-- DropForeignKey
ALTER TABLE "Portefeuille" DROP CONSTRAINT "Portefeuille_utilisateurId_fkey";

-- AlterTable
ALTER TABLE "Categorie" ADD COLUMN     "approvedByAdmin" BOOLEAN NOT NULL DEFAULT true;

-- AlterTable
ALTER TABLE "Portefeuille" ALTER COLUMN "updatedAt" DROP DEFAULT;

-- AlterTable
ALTER TABLE "Produit" ADD COLUMN     "approvedByAdmin" BOOLEAN NOT NULL DEFAULT true;

-- CreateTable
CREATE TABLE "Notification" (
    "id" SERIAL NOT NULL,
    "type" TEXT NOT NULL,
    "titre" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "lu" BOOLEAN NOT NULL DEFAULT false,
    "lien" TEXT,
    "utilisateurId" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Notification_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "Portefeuille" ADD CONSTRAINT "Portefeuille_utilisateurId_fkey" FOREIGN KEY ("utilisateurId") REFERENCES "Utilisateur"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MouvementPortefeuille" ADD CONSTRAINT "MouvementPortefeuille_portefeuilleId_fkey" FOREIGN KEY ("portefeuilleId") REFERENCES "Portefeuille"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Notification" ADD CONSTRAINT "Notification_utilisateurId_fkey" FOREIGN KEY ("utilisateurId") REFERENCES "Utilisateur"("id") ON DELETE CASCADE ON UPDATE CASCADE;
