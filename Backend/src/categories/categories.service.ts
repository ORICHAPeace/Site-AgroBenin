import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class CategoriesService {
  constructor(private prisma: PrismaService) {}

  findAll() {
    return this.prisma.categorie.findMany({
      where: { approvedByAdmin: true },
      include: {
        produits: {
          where: { approvedByAdmin: true },
        },
      },
    });
  }

  findProduits(categorieId?: number) {
    return this.prisma.produit.findMany({
      where: {
        approvedByAdmin: true,
        ...(categorieId ? { categorieId } : {}),
      },
      include: { categorie: true },
      orderBy: { nom: 'asc' },
    });
  }
}
