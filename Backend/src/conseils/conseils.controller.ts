import { Controller, Get, Query } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Controller('conseils')
export class ConseillsController {
  constructor(private prisma: PrismaService) {}

  // Endpoint public — consultable par tous (producteurs, acheteurs)
  @Get()
  findAll(@Query('culture') culture?: string) {
    return this.prisma.conseilAgricole.findMany({
      where: culture ? { culture } : undefined,
      include: {
        admin: {
          include: { utilisateur: { select: { nom: true, prenom: true } } },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }
}
