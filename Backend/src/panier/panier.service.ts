import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class PanierService {
  constructor(private prisma: PrismaService) {}

  // Récupérer le panier de l'acheteur connecté
  async getMonPanier(userId: number) {
    const acheteur = await this.prisma.acheteur.findUnique({
      where: { utilisateurId: userId },
      include: {
        panier: {
          include: {
            produits: {
              include: {
                offre: {
                  include: { produit: true, producteur: { include: { utilisateur: true } } },
                },
              },
            },
          },
        },
      },
    });
    if (!acheteur?.panier) throw new NotFoundException('Panier introuvable');
    return acheteur.panier;
  }

  // Ajouter une offre au panier
  async ajouterAuPanier(userId: number, offreId: number, qte: number) {
    const acheteur = await this.prisma.acheteur.findUnique({
      where: { utilisateurId: userId },
      include: { panier: true },
    });
    if (!acheteur?.panier) throw new NotFoundException('Panier introuvable');

    const offre = await this.prisma.offreProduit.findUnique({ where: { id: offreId } });
    if (!offre) throw new NotFoundException('Offre introuvable');

    // Vérifier la quantité minimale
    const qteMin = offre.qteMinCommande ?? 1;
    if (qte < qteMin) {
      throw new BadRequestException(
        `La quantité minimale de commande pour cette offre est de ${qteMin} ${offre.unite}.`,
      );
    }

    const panierId = acheteur.panier.id;

    // Calculer la quantité déjà dans le panier pour cette offre
    const existing = await this.prisma.panierProduit.findUnique({
      where: { panierId_offreId: { panierId, offreId } },
    });
    const qteDejaDansPanier = existing?.qte ?? 0;
    const qteTotale = qteDejaDansPanier + qte;

    // Vérifier que la quantité totale ne dépasse pas le stock disponible
    if (qteTotale > offre.qteDisponible) {
      throw new BadRequestException(
        `Stock insuffisant pour "${offre.libelle}" : ${offre.qteDisponible} ${offre.unite} disponible(s). ` +
        `Vous en avez déjà ${qteDejaDansPanier} dans votre panier.`,
      );
    }

    if (existing) {
      return this.prisma.panierProduit.update({
        where: { panierId_offreId: { panierId, offreId } },
        data: { qte: qteTotale },
      });
    }

    return this.prisma.panierProduit.create({
      data: { panierId, offreId, qte },
    });
  }

  // Modifier la quantité d'un article
  async modifierQuantite(userId: number, offreId: number, qte: number) {
    const acheteur = await this.prisma.acheteur.findUnique({
      where: { utilisateurId: userId },
      include: { panier: true },
    });
    if (!acheteur?.panier) throw new NotFoundException('Panier introuvable');

    const offre = await this.prisma.offreProduit.findUnique({ where: { id: offreId } });
    if (!offre) throw new NotFoundException('Offre introuvable');

    // Vérifier la quantité minimale
    const qteMin = offre.qteMinCommande ?? 1;
    if (qte < qteMin) {
      throw new BadRequestException(
        `La quantité minimale de commande est de ${qteMin} ${offre.unite}.`,
      );
    }

    // Vérifier que la nouvelle quantité ne dépasse pas le stock
    if (qte > offre.qteDisponible) {
      throw new BadRequestException(
        `Stock insuffisant pour "${offre.libelle}" : seulement ${offre.qteDisponible} ${offre.unite} disponible(s).`,
      );
    }

    const panierId = acheteur.panier.id;
    return this.prisma.panierProduit.update({
      where: { panierId_offreId: { panierId, offreId } },
      data: { qte },
    });
  }

  // Supprimer un article du panier
  async supprimerDuPanier(userId: number, offreId: number) {
    const acheteur = await this.prisma.acheteur.findUnique({
      where: { utilisateurId: userId },
      include: { panier: true },
    });
    if (!acheteur?.panier) throw new NotFoundException('Panier introuvable');

    const panierId = acheteur.panier.id;
    return this.prisma.panierProduit.delete({
      where: { panierId_offreId: { panierId, offreId } },
    });
  }

  // Vider le panier
  async viderPanier(userId: number) {
    const acheteur = await this.prisma.acheteur.findUnique({
      where: { utilisateurId: userId },
      include: { panier: true },
    });
    if (!acheteur?.panier) throw new NotFoundException('Panier introuvable');

    return this.prisma.panierProduit.deleteMany({
      where: { panierId: acheteur.panier.id },
    });
  }
}
