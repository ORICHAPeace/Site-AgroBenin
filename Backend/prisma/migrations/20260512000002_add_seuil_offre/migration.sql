-- Ajout des champs seuilAlerte et qteMinCommande sur OffreProduit

ALTER TABLE "OffreProduit" ADD COLUMN "seuilAlerte"    DOUBLE PRECISION;
ALTER TABLE "OffreProduit" ADD COLUMN "qteMinCommande" DOUBLE PRECISION NOT NULL DEFAULT 1;
