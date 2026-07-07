-- Création de la table Notification

CREATE TABLE "Notification" (
  "id"            SERIAL PRIMARY KEY,
  "type"          TEXT NOT NULL,
  "titre"         TEXT NOT NULL,
  "message"       TEXT NOT NULL,
  "lu"            BOOLEAN NOT NULL DEFAULT false,
  "lien"          TEXT,
  "utilisateurId" INTEGER NOT NULL,
  "createdAt"     TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "Notification_utilisateurId_fkey"
    FOREIGN KEY ("utilisateurId") REFERENCES "Utilisateur"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- Index pour récupérer rapidement les notifs d'un utilisateur
CREATE INDEX "Notification_utilisateurId_idx" ON "Notification"("utilisateurId");
