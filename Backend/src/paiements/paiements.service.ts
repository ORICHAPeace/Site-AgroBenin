import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';
import axios from 'axios';
const { kkiapay } = require('@kkiapay-org/nodejs-sdk');

@Injectable()
export class PaiementsService {
  private k: any;

  private get commissionRate(): number {
    return parseFloat(process.env.COMMISSION_RATE ?? '0.03');
  }

  private get retraitMinimum(): number {
    return parseFloat(process.env.RETRAIT_MINIMUM ?? '1000');
  }

  constructor(
    private prisma: PrismaService,
    private notifs: NotificationsService,
  ) {}

  private getKkiapay() {
    if (!this.k) {
      this.k = kkiapay({
        privatekey: process.env.KKIAPAY_PRIVATE_KEY!,
        publickey:  process.env.KKIAPAY_PUBLIC_KEY!,
        secretkey:  process.env.KKIAPAY_SECRET_KEY!,
        sandbox: true,
      });
    }
    return this.k;
  }

  // ── Créer ou récupérer le portefeuille d'un utilisateur ──────
  async getOrCreatePortefeuille(utilisateurId: number) {
    const existing = await this.prisma.portefeuille.findUnique({
      where: { utilisateurId },
    });
    if (existing) return existing;

    const user = await this.prisma.utilisateur.findUnique({
      where: { id: utilisateurId },
      select: { role: true },
    });
    const type = user?.role === 'administrateur' ? 'admin' : 'producteur';

    return this.prisma.portefeuille.create({
      data: { utilisateurId, type },
    });
  }

  // ─────────────────────────────────────────────────────────────
  // 1. INITIER UN PAIEMENT
  // ─────────────────────────────────────────────────────────────
  async initierPaiement(userId: number, commandeId: number) {
    const acheteur = await this.prisma.acheteur.findUnique({
      where: { utilisateurId: userId },
      include: { utilisateur: true },
    });
    if (!acheteur) throw new NotFoundException('Acheteur introuvable');

    const commande = await this.prisma.commande.findFirst({
      where: { id: commandeId, acheteurId: acheteur.id },
      include: { paiement: true },
    });
    if (!commande) throw new NotFoundException('Commande introuvable');
    if (commande.statut !== 'validee')
      throw new BadRequestException('La commande doit être validée avant paiement');
    if (commande.fraisLivraison === 0)
      throw new BadRequestException('Les frais de livraison ne sont pas encore définis');
    if (commande.paiement?.statut === 'confirme')
      throw new BadRequestException('Cette commande est déjà payée');

    const montantTotal = commande.montant + commande.fraisLivraison;

    const paiement = await this.prisma.paiement.upsert({
      where: { commandeId },
      create: { commandeId, statut: 'en_attente' },
      update: { statut: 'en_attente', datePaiement: null, transactionId: null },
    });

    return {
      paiementId: paiement.id,
      montant: montantTotal,
      reference: `CMD-${String(commandeId).padStart(6, '0')}`,
      telephone: acheteur.utilisateur.telephone,
      nom: [acheteur.utilisateur.prenom, acheteur.utilisateur.nom].filter(Boolean).join(' '),
      email: acheteur.utilisateur.email ?? '',
    };
  }

  // ─────────────────────────────────────────────────────────────
  // 2. CONFIRMER APRÈS SUCCÈS DU WIDGET KKIAPAY
  // ─────────────────────────────────────────────────────────────
  async confirmerPaiement(userId: number, commandeId: number, transactionId: string) {
    const acheteur = await this.prisma.acheteur.findUnique({
      where: { utilisateurId: userId },
    });
    if (!acheteur) throw new NotFoundException('Acheteur introuvable');

    const commande = await this.prisma.commande.findFirst({
      where: { id: commandeId, acheteurId: acheteur.id },
      include: {
        paiement: true,
        lignes: { include: { offre: { include: { producteur: true } } } },
      },
    });
    if (!commande) throw new NotFoundException('Commande introuvable');
    if (!commande.paiement) throw new BadRequestException('Paiement non initié');

    // Vérification Kkiapay
    try {
      const result = await this.getKkiapay().verify(transactionId);
      if (result.status !== 'SUCCESS') {
        throw new BadRequestException(`Transaction invalide : ${result.status}`);
      }
    } catch (err: any) {
      if (err instanceof BadRequestException) throw err;
      console.error('[Kkiapay] Erreur vérification:', err?.message ?? err);
      throw new BadRequestException(
        `Vérification Kkiapay échouée : ${err?.message ?? 'erreur inconnue'}`,
      );
    }

    const montantTotal = commande.montant + commande.fraisLivraison;

    await this.prisma.$transaction(async (tx) => {
      await tx.paiement.update({
        where: { id: commande.paiement!.id },
        data: { statut: 'confirme', datePaiement: new Date(), transactionId },
      });
      await tx.commande.update({
        where: { id: commandeId },
        data: { statut: 'payee' },
      });
    });

    const ref = `CMD-${String(commandeId).padStart(6, '0')}`;

    await this.notifs.creer({
      utilisateurId: userId,
      type: 'paiement_confirme',
      titre: 'Paiement confirmé ✅',
      message: `Votre paiement de ${montantTotal.toLocaleString('fr-FR')} FCFA pour la commande ${ref} a bien été reçu. Confirmez la réception une fois livré.`,
      lien: `/buyer/commandes/${commandeId}`,
    });

    const producteurUserIds = new Set<number>(
      commande.lignes.map((l) => l.offre.producteur.utilisateurId),
    );
    await Promise.all(
      [...producteurUserIds].map((pUserId) =>
        this.notifs.creer({
          utilisateurId: pUserId,
          type: 'paiement_confirme',
          titre: 'Paiement reçu 💰',
          message: `La commande ${ref} a été payée. Les fonds seront libérés après confirmation de réception par l'acheteur.`,
          lien: `/seller/commandes/${commandeId}`,
        }),
      ),
    );

    return { message: 'Paiement confirmé avec succès', montant: montantTotal, commandeId, transactionId };
  }

  // ─────────────────────────────────────────────────────────────
  // 3. CONFIRMER LA RÉCEPTION → créditer les portefeuilles
  //    Commission = 3% sur le montant TOTAL (produits + frais)
  // ─────────────────────────────────────────────────────────────
  async confirmerReception(userId: number, commandeId: number) {
    const acheteur = await this.prisma.acheteur.findUnique({
      where: { utilisateurId: userId },
    });
    if (!acheteur) throw new NotFoundException('Acheteur introuvable');

    const commande = await this.prisma.commande.findFirst({
      where: { id: commandeId, acheteurId: acheteur.id },
      include: {
        paiement: true,
        lignes: {
          include: { offre: { include: { producteur: { include: { utilisateur: true } } } } },
        },
      },
    });
    if (!commande) throw new NotFoundException('Commande introuvable');
    if (commande.statut !== 'payee')
      throw new BadRequestException('La commande doit être payée avant confirmation de réception');
    if (commande.paiement?.statut === 'rembourse')
      throw new BadRequestException('La réception a déjà été confirmée');

    const ref          = `CMD-${String(commandeId).padStart(6, '0')}`;
    const montantTotal = commande.montant + commande.fraisLivraison;

    // Commission plateforme = commissionRate% sur le montant total (produits + frais)
    // Le producteur reçoit le net après déduction de la commission
    const commission = Math.round(montantTotal * this.commissionRate);
    const netTotal   = montantTotal - commission;

    // Regrouper les lignes par producteur
    const soldesParProducteur = new Map<number, { utilisateurId: number; montantProduits: number }>();
    for (const ligne of commande.lignes) {
      const pid = ligne.offre.producteur.id;
      const uid = ligne.offre.producteur.utilisateurId;
      const existing = soldesParProducteur.get(pid);
      soldesParProducteur.set(pid, {
        utilisateurId: uid,
        montantProduits: (existing?.montantProduits ?? 0) + ligne.prixUnitaire * ligne.qte,
      });
    }

    await this.prisma.$transaction(async (tx) => {
      // Marquer réception confirmée
      await tx.paiement.update({
        where: { commandeId },
        data: { statut: 'rembourse' },
      });
      await tx.commande.update({
        where: { id: commandeId },
        data: { dateLivraison: new Date() },
      });

      // Créditer chaque producteur proportionnellement au net (après commission)
      // Part = (montant produits du producteur / total produits) × netTotal
      const totalProduits = commande.montant; // montant produits sans frais
      for (const [, { utilisateurId, montantProduits }] of soldesParProducteur) {
        const partProduits  = totalProduits > 0 ? montantProduits / totalProduits : 1;
        const netProducteur = Math.round(netTotal * partProduits);

        const portefeuille = await this.getOrCreatePortefeuille(utilisateurId);

        await tx.portefeuille.update({
          where: { id: portefeuille.id },
          data: { solde: { increment: netProducteur } },
        });

        await tx.mouvementPortefeuille.create({
          data: {
            portefeuilleId: portefeuille.id,
            type: 'credit',
            montant: netProducteur,
            description: `Vente confirmée — ${ref} (net après ${this.commissionRate * 100}% commission)`,
            commandeId,
          },
        });
      }
    });

    // Notif acheteur
    await this.notifs.creer({
      utilisateurId: userId,
      type: 'reception_confirmee',
      titre: 'Réception confirmée 📦',
      message: `Vous avez confirmé la réception de la commande ${ref}. N'oubliez pas de laisser un avis !`,
      lien: `/buyer/commandes/${commandeId}`,
    });

    // Notif producteur(s)
    for (const [, { utilisateurId, montantProduits }] of soldesParProducteur) {
      const partProduits  = commande.montant > 0 ? montantProduits / commande.montant : 1;
      const netProducteur = Math.round(netTotal * partProduits);
      await this.notifs.creer({
        utilisateurId,
        type: 'reception_confirmee',
        titre: 'Fonds libérés 🎉',
        message: `L'acheteur a confirmé la réception de la commande ${ref}. ${netProducteur.toLocaleString('fr-FR')} FCFA ont été crédités sur votre portefeuille.`,
        lien: `/seller/portefeuille`,
      });
    }

    return { message: "Réception confirmée. Merci d'utiliser AgroBenin !" };
  }

  // ─────────────────────────────────────────────────────────────
  // 4. WEBHOOK KKIAPAY
  // ─────────────────────────────────────────────────────────────
  async handleWebhook(payload: any) {
    if (payload.status !== 'SUCCESS') return { ignored: true };
    const transactionId = payload.transactionId as string;
    if (!transactionId) return { ignored: true };

    const paiement = await this.prisma.paiement.findFirst({ where: { transactionId } });
    if (!paiement || paiement.statut === 'confirme') return { ignored: true };

    await this.prisma.paiement.update({
      where: { id: paiement.id },
      data: { statut: 'confirme', datePaiement: new Date() },
    });
    await this.prisma.commande.update({
      where: { id: paiement.commandeId },
      data: { statut: 'payee' },
    });

    return { processed: true, transactionId };
  }

  // ─────────────────────────────────────────────────────────────
  // 5. PORTEFEUILLE — données complètes pour le vendeur
  // ─────────────────────────────────────────────────────────────
  async getMonPortefeuille(userId: number) {
    const portefeuille = await this.getOrCreatePortefeuille(userId);

    const mouvements = await this.prisma.mouvementPortefeuille.findMany({
      where: { portefeuilleId: portefeuille.id },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });

    // Fonds en attente = commandes payées mais réception pas encore confirmée
    const producteur = await this.prisma.producteur.findUnique({
      where: { utilisateurId: userId },
    });

    let fondsEnAttente = 0;
    if (producteur) {
      const commandesEnAttente = await this.prisma.commande.findMany({
        where: {
          statut: 'payee',
          paiement: { statut: 'confirme' },
          lignes: { some: { offre: { producteurId: producteur.id } } },
        },
      });

      for (const cmd of commandesEnAttente) {
        const montantTotal = cmd.montant + cmd.fraisLivraison;
        const net = Math.round(montantTotal * (1 - this.commissionRate));
        fondsEnAttente += net;
      }
    }

    return {
      solde: portefeuille.solde,
      fondsEnAttente,
      retraitMinimum: this.retraitMinimum,
      commissionRate: this.commissionRate,
      mouvements,
    };
  }

  // ─────────────────────────────────────────────────────────────
  // 6. DEMANDE DE RETRAIT — API Push Kkiapay (serveur → serveur)
  // ─────────────────────────────────────────────────────────────
  async demanderRetrait(userId: number, montant: number, telephone: string) {
    if (!montant || montant <= 0)
      throw new BadRequestException('Montant invalide');

    if (!telephone?.trim())
      throw new BadRequestException('Numéro de téléphone requis');

    const portefeuille = await this.prisma.portefeuille.findUnique({
      where: { utilisateurId: userId },
    });
    if (!portefeuille)
      throw new NotFoundException(
        'Portefeuille introuvable. Aucune vente confirmée pour le moment.',
      );

    if (montant < this.retraitMinimum)
      throw new BadRequestException(
        `Le montant minimum de retrait est de ${this.retraitMinimum.toLocaleString('fr-FR')} FCFA`,
      );

    if (portefeuille.solde < montant)
      throw new BadRequestException(
        `Solde insuffisant. Votre solde disponible est de ${portefeuille.solde.toLocaleString('fr-FR')} FCFA`,
      );

    // Débiter le solde et enregistrer le mouvement de débit
    await this.prisma.$transaction(async (tx) => {
      await tx.portefeuille.update({
        where: { id: portefeuille.id },
        data: { solde: { decrement: montant } },
      });

      await tx.mouvementPortefeuille.create({
        data: {
          portefeuilleId: portefeuille.id,
          type: 'debit',
          montant,
          description: `Retrait vers ${telephone.trim()}`,
        },
      });
    });

    // ── Appel API Push Kkiapay ──────────────────────────────────
    const isSandbox = process.env.KKIAPAY_SANDBOX !== 'false';
    const baseUrl   = isSandbox
      ? 'https://api-sandbox.kkiapay.me'
      : 'https://api.kkiapay.me';

    try {
      const response = await axios.post(
        `${baseUrl}/v1/push`,
        {
          amount:      montant,
          destination: telephone.trim(),
          reason:      `Reversement AgroBenin — retrait vendeur`,
          callback:    `${process.env.APP_URL ?? 'http://localhost:3000'}/paiements/webhook-retrait`,
        },
        {
          headers: {
            'X-API-KEY':     process.env.KKIAPAY_PUBLIC_KEY!,
            'X-PRIVATE-KEY': process.env.KKIAPAY_PRIVATE_KEY!,
            'X-SECRET-KEY':  process.env.KKIAPAY_SECRET_KEY!,
            'Content-Type':  'application/json',
          },
          timeout: 15000,
        },
      );

      const transactionId: string = response.data?.transactionId ?? null;

      return {
        message: `Retrait de ${montant.toLocaleString('fr-FR')} FCFA initié avec succès vers ${telephone.trim()}. Vous recevrez une notification SMS de votre opérateur.`,
        transactionId,
      };

    } catch (err: any) {
      // Kkiapay a refusé → rembourser le solde et annuler le mouvement
      const errMsg: string =
        err?.response?.data?.msg ??
        err?.response?.data?.message ??
        err?.message ??
        'Erreur inconnue';

      await this.prisma.$transaction(async (tx) => {
        await tx.portefeuille.update({
          where: { id: portefeuille.id },
          data: { solde: { increment: montant } },
        });
        await tx.mouvementPortefeuille.deleteMany({
          where: {
            portefeuilleId: portefeuille.id,
            type: 'debit',
            montant,
            description: { contains: telephone.trim() },
          },
        });
      });

      throw new BadRequestException(
        `Le retrait a échoué : ${errMsg}. Votre solde a été restauré.`,
      );
    }
  }
}
