-- Refactor Avis: les avis portent désormais sur le producteur (service global)
-- et non plus sur une offre spécifique.

-- 1. Vider la table Avis (données de test, pas de données de production à conserver)
DELETE FROM "Avis";

-- 2. Supprimer l'ancienne contrainte unique et la colonne offreId
ALTER TABLE "Avis" DROP CONSTRAINT IF EXISTS "Avis_utilisateurId_offreId_key";
ALTER TABLE "Avis" DROP COLUMN IF EXISTS "offreId";

-- 3. Ajouter les nouvelles colonnes
ALTER TABLE "Avis" ADD COLUMN "producteurId" INTEGER NOT NULL;
ALTER TABLE "Avis" ADD COLUMN "commandeId" INTEGER NOT NULL;

-- 4. Ajouter les clés étrangères
ALTER TABLE "Avis" ADD CONSTRAINT "Avis_producteurId_fkey"
  FOREIGN KEY ("producteurId") REFERENCES "Producteur"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "Avis" ADD CONSTRAINT "Avis_commandeId_fkey"
  FOREIGN KEY ("commandeId") REFERENCES "Commande"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- 5. Nouvelle contrainte unique : 1 avis par commande par producteur
ALTER TABLE "Avis" ADD CONSTRAINT "Avis_utilisateurId_producteurId_commandeId_key"
  UNIQUE ("utilisateurId", "producteurId", "commandeId");
