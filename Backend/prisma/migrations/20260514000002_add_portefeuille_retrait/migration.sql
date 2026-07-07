-- Migration: portefeuilles, mouvements, demandes de retrait + transactionId sur Paiement

-- Enum TypePortefeuille
DO $$ BEGIN
  CREATE TYPE "TypePortefeuille" AS ENUM ('producteur', 'admin');
EXCEPTION WHEN duplicate_object THEN null; END $$;

-- Enum TypeMouvement
DO $$ BEGIN
  CREATE TYPE "TypeMouvement" AS ENUM ('credit', 'debit');
EXCEPTION WHEN duplicate_object THEN null; END $$;

-- Enum StatutRetrait
DO $$ BEGIN
  CREATE TYPE "StatutRetrait" AS ENUM ('en_attente', 'traite', 'echoue');
EXCEPTION WHEN duplicate_object THEN null; END $$;

-- Ajouter transactionId sur Paiement
ALTER TABLE "Paiement" ADD COLUMN IF NOT EXISTS "transactionId" TEXT;

-- Table Portefeuille
CREATE TABLE IF NOT EXISTS "Portefeuille" (
  "id"            SERIAL PRIMARY KEY,
  "type"          "TypePortefeuille" NOT NULL,
  "solde"         DOUBLE PRECISION NOT NULL DEFAULT 0,
  "utilisateurId" INTEGER NOT NULL UNIQUE,
  "createdAt"     TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt"     TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Portefeuille_utilisateurId_fkey"
    FOREIGN KEY ("utilisateurId") REFERENCES "Utilisateur"("id") ON DELETE CASCADE
);

-- Table MouvementPortefeuille
CREATE TABLE IF NOT EXISTS "MouvementPortefeuille" (
  "id"             SERIAL PRIMARY KEY,
  "type"           "TypeMouvement" NOT NULL,
  "montant"        DOUBLE PRECISION NOT NULL,
  "description"    TEXT NOT NULL,
  "commandeId"     INTEGER,
  "portefeuilleId" INTEGER NOT NULL,
  "createdAt"      TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "MouvementPortefeuille_portefeuilleId_fkey"
    FOREIGN KEY ("portefeuilleId") REFERENCES "Portefeuille"("id") ON DELETE CASCADE
);

-- Table DemandeRetrait
CREATE TABLE IF NOT EXISTS "DemandeRetrait" (
  "id"             SERIAL PRIMARY KEY,
  "montant"        DOUBLE PRECISION NOT NULL,
  "telephone"      TEXT NOT NULL,
  "statut"         "StatutRetrait" NOT NULL DEFAULT 'en_attente',
  "transactionId"  TEXT,
  "erreur"         TEXT,
  "portefeuilleId" INTEGER NOT NULL,
  "createdAt"      TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt"      TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "DemandeRetrait_portefeuilleId_fkey"
    FOREIGN KEY ("portefeuilleId") REFERENCES "Portefeuille"("id")
);
