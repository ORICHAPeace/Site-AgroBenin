import { Injectable, NotFoundException, ForbiddenException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';

@Injectable()
export class OffresService {
  constructor(
    private prisma: PrismaService,
    private notifs: NotificationsService,
  ) {}

  // ── Toutes les offres publiques ────────────────────────────
  findAll(categorieId?: number) {
    return this.prisma.offreProduit.findMany({
      where: {
        statut: 'disponible',
        ...(categorieId && { produit: { categorieId } }),
      },
      include: {
        produit: { include: { categorie: true } },
        producteur: { include: { utilisateur: true } },
      },
    });
  }

  // ── Offres du producteur connecté ─────────────────────────
  async mesOffres(userId: number) {
    const producteur = await this.prisma.producteur.findUnique({
      where: { utilisateurId: userId },
    });
    if (!producteur) throw new NotFoundException('Producteur introuvable');

    return this.prisma.offreProduit.findMany({
      where: { producteurId: producteur.id },
      include: { produit: { include: { categorie: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  // ── Créer une offre ────────────────────────────────────────
  // Supporte la création à la volée de catégorie et/ou produit
  // si le producteur choisit "Autre" (nomCategorie / nomProduit fournis).
  async create(
    userId: number,
    dto: {
      libelle: string;
      description?: string;
      prixUnitaire: number;
      qteDisponible: number;
      unite: string;
      seuilAlerte?: number;
      qteMinCommande?: number;
      image?: string;
      // Option 1 : produit existant
      produitId?: number;
      // Option 2 : création à la volée
      nomCategorie?: string;
      nomProduit?: string;
      categorieId?: number;
    },
  ) {
    const producteur = await this.prisma.producteur.findUnique({
      where: { utilisateurId: userId },
    });
    if (!producteur) throw new NotFoundException('Producteur introuvable');

    const { produitId, nouvelleCategorie, nouveauProduit } = await this.resoudreProduitId(dto);

    // Notifier tous les admins si une nouvelle catégorie ou un nouveau produit a été créé
    if (nouvelleCategorie || nouveauProduit) {
      const admins = await this.prisma.admin.findMany({
        include: { utilisateur: true },
      });
      const producteurUser = await this.prisma.utilisateur.findUnique({
        where: { id: userId },
        select: { nom: true, prenom: true },
      });
      const nomProducteur = producteurUser
        ? `${producteurUser.prenom} ${producteurUser.nom}`
        : 'Un producteur';

      const parties: string[] = [];
      if (nouvelleCategorie) parties.push(`catégorie "${nouvelleCategorie}"`);
      if (nouveauProduit)    parties.push(`produit "${nouveauProduit}"`);

      await Promise.all(
        admins.map((admin) =>
          this.notifs.creer({
            utilisateurId: admin.utilisateurId,
            type: 'suggestion_catalogue',
            titre: '📋 Nouvelle suggestion de catalogue',
            message: `${nomProducteur} a publié une offre avec ${parties.join(' et ')} inexistant(s) dans le catalogue. Vérifiez et ajustez si nécessaire.`,
            lien: '/admin/produits',
          }),
        ),
      );
    }

    return this.prisma.offreProduit.create({
      data: {
        libelle:        dto.libelle,
        description:    dto.description,
        prixUnitaire:   dto.prixUnitaire,
        qteDisponible:  dto.qteDisponible,
        unite:          dto.unite,
        seuilAlerte:    dto.seuilAlerte ?? null,
        qteMinCommande: dto.qteMinCommande ?? 1,
        image:          dto.image,
        produitId,
        producteurId:   producteur.id,
      },
      include: { produit: { include: { categorie: true } } },
    });
  }

  // ── Modifier une offre ─────────────────────────────────────
  async update(
    userId: number,
    offreId: number,
    dto: Partial<{
      libelle: string;
      description: string;
      prixUnitaire: number;
      qteDisponible: number;
      unite: string;
      seuilAlerte: number | null;
      qteMinCommande: number;
      image: string;
      statut: string;
      produitId: number;
      nomCategorie: string;
      nomProduit: string;
      categorieId: number;
    }>,
  ) {
    const producteur = await this.prisma.producteur.findUnique({
      where: { utilisateurId: userId },
    });
    if (!producteur) throw new NotFoundException('Producteur introuvable');

    const offre = await this.prisma.offreProduit.findFirst({
      where: { id: offreId, producteurId: producteur.id },
    });
    if (!offre) throw new ForbiddenException('Offre introuvable ou non autorisée');

    // Résoudre le produitId si une création à la volée est demandée
    let produitId: number | undefined;
    if (dto.nomCategorie || dto.nomProduit) {
      const resolved = await this.resoudreProduitId(dto as any);
      produitId = resolved.produitId;
    } else if (dto.produitId) {
      produitId = dto.produitId;
    }

    const { nomCategorie, nomProduit, categorieId, produitId: _pid, ...rest } = dto;

    return this.prisma.offreProduit.update({
      where: { id: offreId },
      data: {
        ...rest,
        ...(produitId !== undefined && { produitId }),
      } as any,
      include: { produit: { include: { categorie: true } } },
    });
  }

  // ── Supprimer une offre ────────────────────────────────────
  async remove(userId: number, offreId: number) {
    const producteur = await this.prisma.producteur.findUnique({
      where: { utilisateurId: userId },
    });
    if (!producteur) throw new NotFoundException('Producteur introuvable');

    const offre = await this.prisma.offreProduit.findFirst({
      where: { id: offreId, producteurId: producteur.id },
    });
    if (!offre) throw new ForbiddenException('Offre introuvable ou non autorisée');

    return this.prisma.offreProduit.delete({ where: { id: offreId } });
  }

  // ── Résoudre le produitId (existant ou création à la volée) ─
  // Retourne le produitId + les noms créés (pour notifier l'admin)
  private async resoudreProduitId(dto: {
    produitId?: number;
    categorieId?: number;
    nomCategorie?: string;
    nomProduit?: string;
  }): Promise<{ produitId: number; nouvelleCategorie?: string; nouveauProduit?: string }> {
    // Cas 1 : produit existant fourni directement
    if (dto.produitId) return { produitId: dto.produitId };

    // Cas 2 : création à la volée — on a besoin d'un nom de produit au minimum
    if (!dto.nomProduit?.trim()) {
      throw new BadRequestException('Un produit ou un nom de produit est requis.');
    }

    let nouvelleCategorie: string | undefined;
    let nouveauProduit: string | undefined;

    // Résoudre la catégorie
    let categorieId: number;
    if (dto.categorieId) {
      categorieId = dto.categorieId;
    } else if (dto.nomCategorie?.trim()) {
      const existing = await this.prisma.categorie.findFirst({
        where: { libelle: { equals: dto.nomCategorie.trim(), mode: 'insensitive' } },
      });
      if (existing) {
        categorieId = existing.id;
      } else {
        // Créer directement avec approvedByAdmin: true — visible immédiatement
        const created = await this.prisma.categorie.create({
          data: { libelle: dto.nomCategorie.trim(), approvedByAdmin: true },
        });
        categorieId = created.id;
        nouvelleCategorie = dto.nomCategorie.trim();
      }
    } else {
      throw new BadRequestException('Une catégorie est requise.');
    }

    // Créer le produit s'il n'existe pas déjà dans cette catégorie
    const existingProduit = await this.prisma.produit.findFirst({
      where: {
        nom: { equals: dto.nomProduit.trim(), mode: 'insensitive' },
        categorieId,
      },
    });
    if (existingProduit) return { produitId: existingProduit.id, nouvelleCategorie };

    // Créer directement avec approvedByAdmin: true — visible immédiatement
    const newProduit = await this.prisma.produit.create({
      data: { nom: dto.nomProduit.trim(), categorieId, approvedByAdmin: true },
    });
    nouveauProduit = dto.nomProduit.trim();

    return { produitId: newProduit.id, nouvelleCategorie, nouveauProduit };
  }
}
