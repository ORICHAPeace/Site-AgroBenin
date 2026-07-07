-- Séparer la photo de vérification (selfie inscription) de la photo de profil
-- La colonne "photo" existante devient la photo de profil
-- On ajoute "photoVerification" pour le selfie soumis à l'inscription

ALTER TABLE "Utilisateur" ADD COLUMN "photoVerification" TEXT;

-- Migrer les données existantes des producteurs :
-- leur "photo" actuelle était le selfie de vérification → on la copie dans photoVerification
-- et on vide "photo" pour qu'ils puissent définir une vraie photo de profil
UPDATE "Utilisateur"
SET "photoVerification" = "photo", "photo" = NULL
WHERE "role" = 'producteur' AND "photo" IS NOT NULL;
