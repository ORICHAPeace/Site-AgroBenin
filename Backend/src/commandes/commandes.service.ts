import { Injectable, NotFoundException, ForbiddenException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';

@Injectable()
export class CommandesService {
  constructor(
    private prisma: PrismaService,
    private notifs: NotificationsService,
  ) {}

  // ── ACHETEUR ────────────────────────────────────────────────

  async passerCommande(userId: number, dto: {
    adresseLivraison: string;
    destinataire: string;
    telephone: string;
    coords?: { lat: number; lng: number };
    offreIds?: number[]; // si fourni, on ne prend que ces offres du panier
  }) {
    const acheteur = await this.prisma.acheteur.findUnique({
      where: { utilisateurId: userId },
      include: {
        utilisateur: true,
        panier: {
          include: { produits: { include: { offre: { include: { producteur: true } } } } },
        },
      },
    });

    if (!acheteur?.panier) throw new NotFoundException('Panier introuvable');

    // Filtrer les lignes selon les offreIds fournis (commande par producteur)
    let lignesPanier = acheteur.panier.produits;
    if (dto.offreIds && dto.offreIds.length > 0) {
      lignesPanier = lignesPanier.filter((l) => dto.offreIds!.includes(l.offreId));
    }

    if (lignesPanier.length === 0) throw new NotFoundException('Aucun article trouvé pour cette commande');

    // Vérifier le stock disponible pour chaque offre
    for (const ligne of lignesPanier) {
      if (ligne.qte > ligne.offre.qteDisponible) {
        throw new BadRequestException(
          `Stock insuffisant pour "${ligne.offre.libelle}" : ${ligne.offre.qteDisponible} ${ligne.offre.unite} disponible(s), vous en demandez ${ligne.qte}.`,
        );
      }
    }

    const montant = lignesPanier.reduce(
      (sum, l) => sum + l.offre.prixUnitaire * l.qte, 0,
    );

    // Transaction : créer la commande + décrémenter le stock + vider le panier
    const commande = await this.prisma.$transaction(async (tx) => {
      const cmd = await tx.commande.create({
        data: {
          acheteurId: acheteur.id,
          montant,
          adresseLivraison: dto.adresseLivraison,
          lignes: {
            create: lignesPanier.map((l) => ({
              offreId: l.offreId,
              qte: l.qte,
              prixUnitaire: l.offre.prixUnitaire,
            })),
          },
        },
        include: { lignes: true },
      });

      // Décrémenter le stock de chaque offre
      for (const ligne of lignesPanier) {
        await tx.offreProduit.update({
          where: { id: ligne.offreId },
          data: { qteDisponible: { decrement: ligne.qte } },
        });
      }

      // Vider uniquement les lignes de cette commande du panier
      await tx.panierProduit.deleteMany({
        where: {
          panierId: acheteur.panier!.id,
          offreId: { in: lignesPanier.map((l) => l.offreId) },
        },
      });

      return cmd;
    });

    // ── Notif producteur(s) : nouvelle commande reçue ──
    const ref = `CMD-${String(commande.id).padStart(6, '0')}`;
    const acheteurNom = `${acheteur.utilisateur.prenom} ${acheteur.utilisateur.nom}`;
    const producteurUserIds = new Set<number>(
      lignesPanier.map((l) => l.offre.producteur.utilisateurId),
    );
    await Promise.all(
      [...producteurUserIds].map((pUserId) =>
        this.notifs.creer({
          utilisateurId: pUserId,
          type: 'nouvelle_commande',
          titre: 'Nouvelle commande 🛒',
          message: `${acheteurNom} vient de passer la commande ${ref}.`,
          lien: `/seller/commandes/${commande.id}`,
        }),
      ),
    );

    // ── Notif seuil d'alerte stock ──
    // Vérifier après décrémentation si certaines offres sont sous leur seuil d'alerte
    for (const ligne of lignesPanier) {
      const offre = await this.prisma.offreProduit.findUnique({
        where: { id: ligne.offreId },
        include: { producteur: true },
      });
      if (
        offre &&
        offre.seuilAlerte !== null &&
        offre.qteDisponible <= offre.seuilAlerte
      ) {
        await this.notifs.creer({
          utilisateurId: offre.producteur.utilisateurId,
          type: 'nouvelle_commande', // réutilise un type existant — alerte visible dans le feed
          titre: '⚠️ Stock faible',
          message: `Le stock de "${offre.libelle}" est descendu à ${offre.qteDisponible} ${offre.unite} (seuil : ${offre.seuilAlerte} ${offre.unite}). Pensez à réapprovisionner.`,
          lien: `/seller/produits/${offre.id}/modifier`,
        });
      }
    }

    return commande;
  }

  async mesCommandes(userId: number) {
    const acheteur = await this.prisma.acheteur.findUnique({
      where: { utilisateurId: userId },
    });
    if (!acheteur) throw new NotFoundException('Acheteur introuvable');

    return this.prisma.commande.findMany({
      where: { acheteurId: acheteur.id },
      include: {
        lignes: {
          include: {
            offre: {
              include: {
                produit: true,
                producteur: { include: { utilisateur: true } },
              },
            },
          },
        },
        paiement: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getCommande(userId: number, commandeId: number) {
    const acheteur = await this.prisma.acheteur.findUnique({
      where: { utilisateurId: userId },
    });
    if (!acheteur) throw new NotFoundException('Acheteur introuvable');

    const commande = await this.prisma.commande.findFirst({
      where: { id: commandeId, acheteurId: acheteur.id },
      include: {
        lignes: {
          include: {
            offre: {
              include: {
                produit: true,
                producteur: { include: { utilisateur: true } },
              },
            },
          },
        },
        paiement: true,
      },
    });

    if (!commande) throw new NotFoundException('Commande introuvable');
    return commande;
  }

  // ── VENDEUR ─────────────────────────────────────────────────

  async commandesVendeur(userId: number) {
    const producteur = await this.prisma.producteur.findUnique({
      where: { utilisateurId: userId },
    });
    if (!producteur) throw new NotFoundException('Producteur introuvable');

    return this.prisma.commande.findMany({
      where: {
        lignes: { some: { offre: { producteurId: producteur.id } } },
      },
      include: {
        acheteur: { include: { utilisateur: true } },
        lignes: {
          where: { offre: { producteurId: producteur.id } },
          include: {
            offre: { include: { produit: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getCommandeVendeur(userId: number, commandeId: number) {
    const producteur = await this.prisma.producteur.findUnique({
      where: { utilisateurId: userId },
    });
    if (!producteur) throw new NotFoundException('Producteur introuvable');

    const commande = await this.prisma.commande.findFirst({
      where: {
        id: commandeId,
        lignes: { some: { offre: { producteurId: producteur.id } } },
      },
      include: {
        acheteur: { include: { utilisateur: true } },
        lignes: {
          where: { offre: { producteurId: producteur.id } },
          include: { offre: { include: { produit: true } } },
        },
        paiement: true,
      },
    });

    if (!commande) throw new NotFoundException('Commande introuvable');
    return commande;
  }

  async validerCommande(
    userId: number,
    commandeId: number,
    statut: 'validee' | 'rejetee',
    fraisLivraison?: number,
    dateLivraison?: string,
    raisonRejet?: string,
  ) {
    const producteur = await this.prisma.producteur.findUnique({
      where: { utilisateurId: userId },
    });
    if (!producteur) throw new NotFoundException('Producteur introuvable');

    const commande = await this.prisma.commande.findFirst({
      where: {
        id: commandeId,
        lignes: { some: { offre: { producteurId: producteur.id } } },
      },
    });
    if (!commande) throw new ForbiddenException('Commande introuvable ou non autorisée');

    // Une fois validée ou rejetée, on ne peut plus modifier
    if (commande.statut !== 'en_attente') {
      throw new ForbiddenException('Cette commande ne peut plus être modifiée');
    }

    const updated = await this.prisma.commande.update({
      where: { id: commandeId },
      data: {
        statut,
        ...(fraisLivraison !== undefined && { fraisLivraison }),
        ...(dateLivraison && { dateLivraison: new Date(dateLivraison) }),
        ...(statut === 'rejetee' && raisonRejet && { raisonRejet }),
      },
    });

    // Si rejetée → restaurer le stock
    if (statut === 'rejetee') {
      const commandeAvecLignes = await this.prisma.commande.findUnique({
        where: { id: commandeId },
        include: { lignes: true },
      });
      if (commandeAvecLignes) {
        for (const ligne of commandeAvecLignes.lignes) {
          await this.prisma.offreProduit.update({
            where: { id: ligne.offreId },
            data: { qteDisponible: { increment: ligne.qte } },
          });
        }
      }
    }

    // ── Notif acheteur ──
    const commandeAvecAcheteur = await this.prisma.commande.findUnique({
      where: { id: commandeId },
      include: { acheteur: { include: { utilisateur: true } } },
    });
    if (commandeAvecAcheteur) {
      const ref = `CMD-${String(commandeId).padStart(6, '0')}`;
      const acheteurUserId = commandeAvecAcheteur.acheteur.utilisateurId;

      if (statut === 'validee') {
        const fraisMsg = fraisLivraison && fraisLivraison > 0
          ? ` Les frais de livraison sont de ${fraisLivraison.toLocaleString('fr-FR')} FCFA.`
          : '';
        await this.notifs.creer({
          utilisateurId: acheteurUserId,
          type: 'commande_validee',
          titre: 'Commande validée ✅',
          message: `Votre commande ${ref} a été acceptée par le producteur.${fraisMsg} Vous pouvez maintenant procéder au paiement.`,
          lien: `/buyer/commandes/${commandeId}`,
        });
      } else {
        await this.notifs.creer({
          utilisateurId: acheteurUserId,
          type: 'commande_rejetee',
          titre: 'Commande rejetée ❌',
          message: `Votre commande ${ref} a été rejetée par le producteur.${raisonRejet ? ` Motif : ${raisonRejet}` : ''} Vous pouvez passer une nouvelle commande.`,
          lien: `/buyer/commandes/${commandeId}`,
        });
      }
    }

    return updated;
  }

  // ── STATISTIQUES VENDEUR ─────────────────────────────────────

  async statsVentes(userId: number, debut?: string, fin?: string) {
    const producteur = await this.prisma.producteur.findUnique({
      where: { utilisateurId: userId },
    });
    if (!producteur) throw new NotFoundException('Producteur introuvable');

    // Filtre de date sur les commandes payées
    const dateFilter: any = {};
    if (debut) dateFilter.gte = new Date(debut);
    if (fin) {
      const finDate = new Date(fin);
      finDate.setHours(23, 59, 59, 999);
      dateFilter.lte = finDate;
    }
    const createdAtFilter = Object.keys(dateFilter).length > 0 ? { createdAt: dateFilter } : {};

    // Toutes les commandes payées de ce producteur
    const commandes = await this.prisma.commande.findMany({
      where: {
        statut: 'payee',
        ...createdAtFilter,
        lignes: { some: { offre: { producteurId: producteur.id } } },
      },
      include: {
        acheteur: { include: { utilisateur: true } },
        lignes: {
          where: { offre: { producteurId: producteur.id } },
          include: { offre: { include: { produit: true } } },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    // Calcul du montant total d'une commande pour ce producteur
    // = montant des lignes de ce producteur + frais de livraison
    // (les frais de livraison sont attribués entièrement à ce producteur
    //  car une commande = un producteur dans le flux normal)
    const montantCommande = (c: typeof commandes[0]) => {
      const montantProduits = c.lignes.reduce((s, l) => s + l.prixUnitaire * l.qte, 0);
      return montantProduits + c.fraisLivraison;
    };

    // Revenus par mois (année courante) — produits + frais de livraison
    const annee = new Date().getFullYear();
    const revenusMensuels = Array(12).fill(0);
    commandes.forEach((c) => {
      const mois    = new Date(c.createdAt).getMonth();
      const anneeCmd = new Date(c.createdAt).getFullYear();
      if (anneeCmd === annee) {
        revenusMensuels[mois] += montantCommande(c);
      }
    });

    // Total revenu = somme (produits + frais) sur toutes les commandes payées
    const totalRevenu = commandes.reduce((s, c) => s + montantCommande(c), 0);

    // Mois courant
    const moisCourant       = new Date().getMonth();
    const revenuMoisCourant = revenusMensuels[moisCourant];

    // Commandes en attente (pas de filtre de date — on veut toujours le total actuel)
    const enAttente = await this.prisma.commande.count({
      where: {
        statut: { in: ['en_attente', 'validee'] },
        lignes: { some: { offre: { producteurId: producteur.id } } },
      },
    });

    // Historique des ventes — une ligne par commande (pas par produit)
    // pour afficher le vrai montant encaissé (produits + frais)
    const historique = commandes.map((c) => {
      const montantProduits = c.lignes.reduce((s, l) => s + l.prixUnitaire * l.qte, 0);
      const total           = montantProduits + c.fraisLivraison;
      // Résumé des produits de la commande
      const produitLabel = c.lignes.length === 1
        ? c.lignes[0].offre.libelle
        : `${c.lignes[0].offre.libelle} +${c.lignes.length - 1} autre(s)`;

      return {
        id:           c.id,
        reference:    `CMD-${String(c.id).padStart(6, '0')}`,
        produit:      produitLabel,
        produitImage: c.lignes[0]?.offre.image ?? null,
        acheteur:     `${c.acheteur.utilisateur.prenom} ${c.acheteur.utilisateur.nom}`,
        date:         c.createdAt,
        montantProduits,
        fraisLivraison: c.fraisLivraison,
        montant:      total,
        nbArticles:   c.lignes.length,
      };
    });

    return {
      totalRevenu,
      revenuMoisCourant,
      totalCommandesPayees: commandes.length,
      enAttente,
      revenusMensuels,
      historique,
    };
  }
}
