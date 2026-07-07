-- Migration: add raisonRejet to Commande + isDisabled to Utilisateur

-- Ajouter la raison de rejet sur les commandes
ALTER TABLE "Commande" ADD COLUMN IF NOT EXISTS "raisonRejet" TEXT;

-- Ajouter le flag désactivation manuelle sur les utilisateurs
ALTER TABLE "Utilisateur" ADD COLUMN IF NOT EXISTS "isDisabled" BOOLEAN NOT NULL DEFAULT false;
