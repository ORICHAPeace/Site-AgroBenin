import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

export type NotifType =
  | 'nouvelle_commande'
  | 'commande_validee'
  | 'commande_rejetee'
  | 'commande_annulee'
  | 'frais_definis'
  | 'paiement_confirme'
  | 'reception_confirmee'
  | 'suggestion_catalogue';

@Injectable()
export class NotificationsService {
  constructor(private prisma: PrismaService) {}

  // ── CRÉER UNE NOTIFICATION ─────────────────────────────────
  async creer(params: {
    utilisateurId: number;
    type: NotifType;
    titre: string;
    message: string;
    lien?: string;
  }) {
    return this.prisma.notification.create({ data: params });
  }

  // ── LISTER LES NOTIFS D'UN UTILISATEUR ────────────────────
  async mesNotifications(utilisateurId: number) {
    return this.prisma.notification.findMany({
      where: { utilisateurId },
      orderBy: { createdAt: 'desc' },
      take: 50, // max 50 notifs affichées
    });
  }

  // ── MARQUER UNE NOTIF COMME LUE ───────────────────────────
  async marquerLue(utilisateurId: number, notifId: number) {
    return this.prisma.notification.updateMany({
      where: { id: notifId, utilisateurId },
      data: { lu: true },
    });
  }

  // ── MARQUER TOUTES COMME LUES ─────────────────────────────
  async toutMarquerLu(utilisateurId: number) {
    return this.prisma.notification.updateMany({
      where: { utilisateurId, lu: false },
      data: { lu: true },
    });
  }

  // ── SUPPRIMER UNE NOTIF ───────────────────────────────────
  async supprimer(utilisateurId: number, notifId: number) {
    return this.prisma.notification.deleteMany({
      where: { id: notifId, utilisateurId },
    });
  }

  // ── SUPPRIMER TOUTES LES NOTIFS ───────────────────────────
  async toutSupprimer(utilisateurId: number) {
    return this.prisma.notification.deleteMany({
      where: { utilisateurId },
    });
  }
}
