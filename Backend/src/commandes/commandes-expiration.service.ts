import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';

@Injectable()
export class CommandesExpirationService {
  private readonly logger = new Logger(CommandesExpirationService.name);

  constructor(
    private prisma: PrismaService,
    private notifs: NotificationsService,
  ) {}

  // ── Toutes les 10 minutes : expire les commandes en_attente > 24h ──
  @Cron('0 */10 * * * *')
  async expirerCommandesNonValidees() {
    const limite = new Date(Date.now() - 24 * 60 * 60 * 1000); // il y a 24h

    const commandes = await this.prisma.commande.findMany({
      where: {
        statut: 'en_attente',
        createdAt: { lt: limite },
      },
      include: {
        lignes: true,
        acheteur: { include: { utilisateur: true } },
      },
    });

    if (commandes.length === 0) return;

    this.logger.log(`Expiration de ${commandes.length} commande(s) non validée(s) sous 24h`);

    for (const commande of commandes) {
      await this.prisma.$transaction(async (tx) => {
        // Marquer comme annulée
        await tx.commande.update({
          where: { id: commande.id },
          data: { statut: 'annulee' },
        });

        // Restaurer le stock
        for (const ligne of commande.lignes) {
          await tx.offreProduit.update({
            where: { id: ligne.offreId },
            data: { qteDisponible: { increment: ligne.qte } },
          });
        }
      });

      // Notifier l'acheteur
      const ref = `CMD-${String(commande.id).padStart(6, '0')}`;
      await this.notifs.creer({
        utilisateurId: commande.acheteur.utilisateurId,
        type: 'commande_annulee',
        titre: 'Commande expirée ⏰',
        message: `Votre commande ${ref} a expiré car le producteur n'a pas répondu sous 24h. Vous pouvez passer une nouvelle commande.`,
        lien: `/buyer/commandes/${commande.id}`,
      });
    }
  }

  // ── Toutes les 10 minutes : expire les commandes validées non payées > 24h ──
  @Cron('0 */10 * * * *')
  async expirerCommandesNonPayees() {
    const limite = new Date(Date.now() - 24 * 60 * 60 * 1000);

    // Commandes validées depuis plus de 24h sans paiement confirmé
    const commandes = await this.prisma.commande.findMany({
      where: {
        statut: 'validee',
        updatedAt: { lt: limite },
        OR: [
          { paiement: null },
          { paiement: { statut: { not: 'confirme' } } },
        ],
      },
      include: {
        lignes: {
          include: { offre: { include: { producteur: true } } },
        },
        acheteur: { include: { utilisateur: true } },
      },
    });

    if (commandes.length === 0) return;

    this.logger.log(`Expiration de ${commandes.length} commande(s) non payée(s) sous 24h`);

    for (const commande of commandes) {
      await this.prisma.$transaction(async (tx) => {
        // Marquer comme annulée
        await tx.commande.update({
          where: { id: commande.id },
          data: { statut: 'annulee' },
        });

        // Restaurer le stock
        for (const ligne of commande.lignes) {
          await tx.offreProduit.update({
            where: { id: ligne.offreId },
            data: { qteDisponible: { increment: ligne.qte } },
          });
        }

        // Annuler le paiement en attente s'il existe
        await tx.paiement.updateMany({
          where: { commandeId: commande.id, statut: 'en_attente' },
          data: { statut: 'echoue' },
        });
      });

      const ref = `CMD-${String(commande.id).padStart(6, '0')}`;

      // Notifier l'acheteur
      await this.notifs.creer({
        utilisateurId: commande.acheteur.utilisateurId,
        type: 'commande_annulee',
        titre: 'Commande expirée ⏰',
        message: `Votre commande ${ref} a expiré car le paiement n'a pas été effectué sous 24h après validation.`,
        lien: `/buyer/commandes/${commande.id}`,
      });

      // Notifier le(s) producteur(s)
      const producteurUserIds = new Set<number>(
        commande.lignes.map((l) => l.offre.producteur.utilisateurId),
      );
      await Promise.all(
        [...producteurUserIds].map((pUserId) =>
          this.notifs.creer({
            utilisateurId: pUserId,
            type: 'commande_annulee',
            titre: 'Commande annulée — paiement expiré',
            message: `La commande ${ref} a été annulée car l'acheteur n'a pas payé sous 24h. Le stock a été restauré.`,
            lien: `/seller/commandes/${commande.id}`,
          }),
        ),
      );
    }
  }
}
