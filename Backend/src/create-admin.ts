/**
 * Script pour créer un compte administrateur directement en base.
 * Usage : npx ts-node -r tsconfig-paths/register src/create-admin.ts
 */
import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import * as bcrypt from 'bcrypt';

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
const prisma = new PrismaClient({ adapter } as any);

async function main() {
  const telephone = '0146073743';
  const password  = '123456';

  // Vérifier si l'admin existe déjà
  const existing = await prisma.utilisateur.findUnique({ where: { telephone } });
  if (existing) {
    console.log(`⚠️  Un utilisateur avec le numéro ${telephone} existe déjà (id=${existing.id}, role=${existing.role})`);
    return;
  }

  const hashed = await bcrypt.hash(password, 10);

  const admin = await prisma.utilisateur.create({
    data: {
      nom:        'ORICHA',
      prenom:     'Peace',
      telephone,
      password:   hashed,
      role:       'administrateur',
      isVerified: true,          // pas besoin d'OTP
      admin:      { create: {} },
    },
  });

  console.log('✅ Compte admin créé avec succès !');
  console.log(`   Nom       : ${admin.nom} ${admin.prenom}`);
  console.log(`   Téléphone : ${telephone}`);
  console.log(`   Mot de passe : ${password}`);
  console.log(`   ID : ${admin.id}`);
}

main()
  .catch((e) => { console.error('❌ Erreur :', e.message); process.exit(1); })
  .finally(() => prisma.$disconnect());
