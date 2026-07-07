-- Migration: suppression de DemandeRetrait et StatutRetrait

-- Supprimer la table DemandeRetrait
DROP TABLE IF EXISTS "DemandeRetrait";

-- Supprimer l'enum StatutRetrait
DROP TYPE IF EXISTS "StatutRetrait";
