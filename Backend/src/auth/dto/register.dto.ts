import { Role } from '@prisma/client';

export class RegisterDto {
  nom: string;
  prenom: string;
  telephone: string;
  password: string;
  email?: string;
  sexe?: string;
  adresse?: string;
  dateNaissance?: string;
  /** Photo de profil (optionnelle, modifiable après inscription) */
  photo?: string;
  /** Selfie soumis à l'inscription pour vérification d'identité — producteurs uniquement */
  photoVerification?: string;
  role: Role;
  // Champs spécifiques producteur
  carteIdentite?: string;
}
