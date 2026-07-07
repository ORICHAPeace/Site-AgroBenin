import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class AdminService {
  constructor(private prisma: PrismaService) {}

  // ── DASHBOARD STATS ──────────────────────────────────────────

  async getStats(debut?: Date, fin?: Date) {
    // S'assurer que fin couvre toute la journée (23:59:59.999)
    if (fin) {
      fin.setHours(23, 59, 59, 999);
    }
    const dateFilter     = debut && fin ? { gte: debut, lte: fin } : undefined;
    const commandeFilter = dateFilter ? { createdAt: dateFilter } : {};
    const userFilter     = dateFilter ? { createdAt: dateFilter } : {};

    const [
      totalUtilisateurs,
      totalAcheteurs,
      totalProducteurs,
      producteursEnAttente,
      totalOffres,
      totalCommandes,
      commandesEnAttente,
      totalCategories,
    ] = await Promise.all([
      this.prisma.utilisateur.count({ where: userFilter }),
      this.prisma.acheteur.count(),
      this.prisma.producteur.count(),
      this.prisma.producteur.count({
        where: {
          approvedByAdmin: false,
          utilisateur: { isVerified: true, isRejected: false },
        },
      }),
      this.prisma.offreProduit.count(),
      this.prisma.commande.count({ where: commandeFilter }),
      this.prisma.commande.count({ where: { statut: 'en_attente', ...commandeFilter } }),
      this.prisma.categorie.count(),
    ]);

    // Revenus = commandes payées sur la période
    // On filtre sur la date de création de la commande (cohérent avec commandeFilter)
    const commandesPayees = await this.prisma.commande.findMany({
      where: {
        statut: 'payee',
        ...(dateFilter && { createdAt: dateFilter }),
      },
      include: { paiement: true },
    });
    const revenuTotal = commandesPayees.reduce(
      (sum, c) => sum + c.montant + c.fraisLivraison,
      0,
    );

    // Commission plateforme = commissionRate% du revenu total
    const commissionRate  = parseFloat(process.env.COMMISSION_RATE ?? '0.03');
    const commissionTotal = Math.round(revenuTotal * commissionRate);

    // Inscriptions par mois (année courante ou période)
    const annee     = new Date().getFullYear();
    const debutMois = debut ?? new Date(`${annee}-01-01`);
    const finMois   = fin   ?? new Date(`${annee}-12-31`);
    const utilisateursParMois = await this.prisma.utilisateur.findMany({
      where: { createdAt: { gte: debutMois, lte: finMois } },
      select: { createdAt: true },
    });
    const inscriptionsParMois = Array(12).fill(0);
    utilisateursParMois.forEach((u) => {
      inscriptionsParMois[new Date(u.createdAt).getMonth()]++;
    });

    return {
      totalUtilisateurs,
      totalAcheteurs,
      totalProducteurs,
      producteursEnAttente,
      totalOffres,
      totalCommandes,
      commandesEnAttente,
      totalCategories,
      revenuTotal,
      commissionTotal,
      inscriptionsParMois,
    };
  }

  // ── UTILISATEURS ─────────────────────────────────────────────

  async getUtilisateurs() {
    return this.prisma.utilisateur.findMany({
      select: {
        id: true,
        nom: true,
        prenom: true,
        telephone: true,
        email: true,
        adresse: true,
        role: true,
        isVerified: true,
        isRejected: true,
        isDisabled: true,
        photo: true,
        photoVerification: true,
        createdAt: true,
        producteur: { select: { id: true, carteIdentite: true, approvedByAdmin: true } },
        acheteur:   { select: { id: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  // Valider, rejeter ou désactiver/activer un compte utilisateur
  async validerProducteur(userId: number, action: 'valider' | 'rejeter' | 'activer' | 'desactiver') {
    const user = await this.prisma.utilisateur.findUnique({
      where: { id: userId },
      include: { producteur: true },
    });
    if (!user) throw new NotFoundException('Utilisateur introuvable');

    if (action === 'valider') {
      // Valider = approuver le producteur (OTP déjà vérifié)
      await this.prisma.utilisateur.update({
        where: { id: userId },
        data: { isRejected: false },
      });
      if (user.producteur) {
        await this.prisma.producteur.update({
          where: { id: user.producteur.id },
          data: { approvedByAdmin: true },
        });
      }
      return { id: userId, action: 'valider' };
    }

    if (action === 'rejeter') {
      // Rejeter = marquer comme rejeté, retirer l'approbation admin
      await this.prisma.utilisateur.update({
        where: { id: userId },
        data: { isRejected: true },
      });
      if (user.producteur) {
        await this.prisma.producteur.update({
          where: { id: user.producteur.id },
          data: { approvedByAdmin: false },
        });
      }
      return { id: userId, action: 'rejeter' };
    }

    if (action === 'desactiver') {
      // Désactiver = bloquer la connexion sans toucher à isVerified
      await this.prisma.utilisateur.update({
        where: { id: userId },
        data: { isDisabled: true },
      });
      return { id: userId, action: 'desactiver' };
    }

    if (action === 'activer') {
      // Activer = rétablir la connexion
      await this.prisma.utilisateur.update({
        where: { id: userId },
        data: { isDisabled: false, isRejected: false },
      });
      return { id: userId, action: 'activer' };
    }
  }

  // ── COMMANDES (historique lecture seule) ─────────────────────

  async getCommandes() {
    return this.prisma.commande.findMany({
      include: {
        acheteur: {
          include: { utilisateur: { select: { nom: true, prenom: true, telephone: true, adresse: true } } },
        },
        lignes: {
          include: {
            offre: {
              include: {
                produit: true,
                producteur: { include: { utilisateur: { select: { nom: true, prenom: true } } } },
              },
            },
          },
        },
        paiement: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  // ── OFFRES / PRODUITS (historique lecture seule) ──────────────

  async getOffres() {
    return this.prisma.offreProduit.findMany({
      include: {
        produit: { include: { categorie: true } },
        producteur: { include: { utilisateur: { select: { nom: true, prenom: true } } } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  // ── PRODUITS (CRUD) ──────────────────────────────────────────

  async getProduits() {
    return this.prisma.produit.findMany({
      include: {
        categorie: true,
        offres: { select: { id: true, statut: true } },
      },
      orderBy: { nom: 'asc' },
    });
  }

  async createProduit(dto: { nom: string; description?: string; categorieId: number }) {
    return this.prisma.produit.create({
      data: dto,
      include: { categorie: true },
    });
  }

  async updateProduit(id: number, dto: { nom?: string; description?: string; categorieId?: number }) {
    return this.prisma.produit.update({
      where: { id },
      data: dto,
      include: { categorie: true },
    });
  }

  async deleteProduit(id: number) {
    // Vérifier qu'il n'y a pas d'offres actives liées
    const offresCount = await this.prisma.offreProduit.count({ where: { produitId: id } });
    if (offresCount > 0) {
      throw new Error(`Ce produit a ${offresCount} offre(s) associée(s) et ne peut pas être supprimé.`);
    }
    return this.prisma.produit.delete({ where: { id } });
  }

  async getOffresDuProduit(produitId: number) {
    return this.prisma.offreProduit.findMany({
      where: { produitId },
      include: {
        producteur: { include: { utilisateur: { select: { nom: true, prenom: true } } } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  // ── CATEGORIES (CRUD) ────────────────────────────────────────

  async getCategories() {
    return this.prisma.categorie.findMany({
      include: {
        produits: {
          include: { offres: { select: { id: true } } },
        },
      },
      orderBy: { libelle: 'asc' },
    });
  }

  async getCategoriesEnAttente() {
    return this.prisma.categorie.findMany({
      where: { approvedByAdmin: false },
      include: { produits: { where: { approvedByAdmin: false } } },
      orderBy: { libelle: 'asc' },
    });
  }

  async approuverCategorie(id: number, approuver: boolean) {
    if (!approuver) {
      // Rejeter = supprimer la catégorie et ses produits en attente (sans offres)
      await this.prisma.produit.deleteMany({ where: { categorieId: id, approvedByAdmin: false } });
      return this.prisma.categorie.delete({ where: { id } });
    }
    return this.prisma.categorie.update({
      where: { id },
      data: { approvedByAdmin: true },
    });
  }

  async approuverProduit(id: number, approuver: boolean) {
    if (!approuver) {
      return this.prisma.produit.delete({ where: { id } });
    }
    return this.prisma.produit.update({
      where: { id },
      data: { approvedByAdmin: true },
    });
  }

  async createCategorie(dto: { libelle: string; description?: string; image?: string }) {
    return this.prisma.categorie.create({ data: dto });
  }

  async updateCategorie(id: number, dto: { libelle?: string; description?: string; image?: string }) {
    return this.prisma.categorie.update({ where: { id }, data: dto });
  }

  async deleteCategorie(id: number) {
    const nbProduits = await this.prisma.produit.count({ where: { categorieId: id } });
    if (nbProduits > 0) {
      throw new Error(`Cette catégorie contient ${nbProduits} produit(s) et ne peut pas être supprimée.`);
    }
    return this.prisma.categorie.delete({ where: { id } });
  }

  // ── CONSEILS AGRICOLES (CRUD admin) ─────────────────────────

  async getConseils() {
    return this.prisma.conseilAgricole.findMany({
      include: {
        admin: {
          include: { utilisateur: { select: { nom: true, prenom: true } } },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async createConseil(
    userId: number,
    dto: { titre: string; culture: string; type: string; contenu: string },
  ) {
    const admin = await this.prisma.admin.findUnique({ where: { utilisateurId: userId } });
    if (!admin) throw new NotFoundException('Admin introuvable');
    return this.prisma.conseilAgricole.create({
      data: { ...dto, adminId: admin.id },
      include: { admin: { include: { utilisateur: { select: { nom: true, prenom: true } } } } },
    });
  }

  async updateConseil(
    id: number,
    dto: { titre?: string; culture?: string; type?: string; contenu?: string },
  ) {
    return this.prisma.conseilAgricole.update({
      where: { id },
      data: dto,
      include: { admin: { include: { utilisateur: { select: { nom: true, prenom: true } } } } },
    });
  }

  async deleteConseil(id: number) {
    return this.prisma.conseilAgricole.delete({ where: { id } });
  }
}
