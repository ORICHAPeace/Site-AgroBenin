import {
  Injectable,
  NotFoundException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class AvisService {
  constructor(private prisma: PrismaService) {}

  // ── CRÉER UN AVIS ──────────────────────────────────────────
  // L'acheteur laisse un avis sur un producteur après réception d'une commande.
  // Condition : avoir une commande payée (réception confirmée) de ce producteur.

  async creerAvis(
    userId: number,
    dto: { producteurId: number; commandeId: number; note: number; commentaire?: string },
  ) {
    const acheteur = await this.prisma.acheteur.findUnique({
      where: { utilisateurId: userId },
    });
    if (!acheteur) throw new NotFoundException('Acheteur introuvable.');

    // Vérifier que la commande appartient à cet acheteur, est payée et confirmée (rembourse = réception confirmée)
    const commande = await this.prisma.commande.findFirst({
      where: {
        id: dto.commandeId,
        acheteurId: acheteur.id,
        statut: 'payee',
        paiement: { statut: 'rembourse' },
        lignes: {
          some: {
            offre: { producteurId: dto.producteurId },
          },
        },
      },
    });
    if (!commande)
      throw new ForbiddenException(
        'Vous ne pouvez laisser un avis que sur une commande reçue de ce producteur.',
      );

    const existing = await this.prisma.avis.findUnique({
      where: {
        utilisateurId_producteurId_commandeId: {
          utilisateurId: userId,
          producteurId: dto.producteurId,
          commandeId: dto.commandeId,
        },
      },
    });
    if (existing)
      throw new ConflictException('Vous avez déjà laissé un avis pour cette commande.');

    return this.prisma.avis.create({
      data: {
        utilisateurId: userId,
        producteurId: dto.producteurId,
        commandeId: dto.commandeId,
        note: dto.note,
        commentaire: dto.commentaire,
      },
      include: {
        utilisateur: { select: { nom: true, prenom: true, photo: true } },
        producteur: {
          include: { utilisateur: { select: { nom: true, prenom: true } } },
        },
      },
    });
  }

  // ── MODIFIER UN AVIS ───────────────────────────────────────

  async modifierAvis(
    userId: number,
    avisId: number,
    dto: { note?: number; commentaire?: string },
  ) {
    const avis = await this.prisma.avis.findUnique({ where: { id: avisId } });
    if (!avis) throw new NotFoundException('Avis introuvable.');
    if (avis.utilisateurId !== userId)
      throw new ForbiddenException('Vous ne pouvez modifier que vos propres avis.');

    return this.prisma.avis.update({
      where: { id: avisId },
      data: {
        ...(dto.note !== undefined && { note: dto.note }),
        ...(dto.commentaire !== undefined && { commentaire: dto.commentaire }),
      },
      include: {
        utilisateur: { select: { nom: true, prenom: true, photo: true } },
      },
    });
  }

  // ── SUPPRIMER UN AVIS ──────────────────────────────────────

  async supprimerAvis(userId: number, avisId: number) {
    const avis = await this.prisma.avis.findUnique({ where: { id: avisId } });
    if (!avis) throw new NotFoundException('Avis introuvable.');
    if (avis.utilisateurId !== userId)
      throw new ForbiddenException('Vous ne pouvez supprimer que vos propres avis.');

    return this.prisma.avis.delete({ where: { id: avisId } });
  }

  // ── AVIS D'UN PRODUCTEUR (par userId du producteur) ────────
  // Agrège tous les avis reçus par ce producteur.
  // Utilisé par la marketplace pour afficher la réputation du vendeur.

  async avisParProducteur(userId: number) {
    const producteur = await this.prisma.producteur.findUnique({
      where: { utilisateurId: userId },
    });

    if (!producteur) {
      return { moyenne: 0, total: 0, distribution: [], avis: [] };
    }

    const avis = await this.prisma.avis.findMany({
      where: { producteurId: producteur.id },
      include: {
        utilisateur: { select: { nom: true, prenom: true, photo: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    const total = avis.length;
    const moyenne = total
      ? Math.round((avis.reduce((s, a) => s + a.note, 0) / total) * 10) / 10
      : 0;

    const distribution = [1, 2, 3, 4, 5].map((n) => ({
      note: n,
      count: avis.filter((a) => a.note === n).length,
    }));

    const avisFormates = avis.map((a) => ({
      id: a.id,
      note: a.note,
      commentaire: a.commentaire,
      createdAt: a.createdAt,
      auteur: a.utilisateur,
    }));

    return { moyenne, total, distribution, avis: avisFormates };
  }

  // ── MES AVIS ENVOYÉS (acheteur connecté) ──────────────────

  async mesAvis(userId: number) {
    return this.prisma.avis.findMany({
      where: { utilisateurId: userId },
      include: {
        producteur: {
          include: {
            utilisateur: { select: { nom: true, prenom: true, photo: true } },
          },
        },
        commande: { select: { id: true, createdAt: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  // ── AVIS REÇUS (producteur connecté) ──────────────────────

  async avisRecus(userId: number) {
    return this.avisParProducteur(userId);
  }
}
