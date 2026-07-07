import {
  Controller, Post, Get, Param, ParseIntPipe,
  Body, UseGuards, Request, HttpCode, HttpStatus, Headers,
} from '@nestjs/common';
import { PaiementsService } from './paiements.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@Controller('paiements')
export class PaiementsController {
  constructor(private readonly paiementsService: PaiementsService) {}

  // ── Webhook Kkiapay paiement entrant (pas de JWT) ─────────
  @Post('webhook')
  @HttpCode(HttpStatus.OK)
  webhook(@Body() payload: any) {
    return this.paiementsService.handleWebhook(payload);
  }

  // ── Webhook Kkiapay retrait (callback Push) ────────────────
  @Post('webhook-retrait')
  @HttpCode(HttpStatus.OK)
  webhookRetrait(@Body() payload: any) {
    // Kkiapay notifie la fin du traitement du Push
    // On peut mettre à jour le statut si nécessaire (PENDING → SUCCESS/FAILED)
    return { received: true };
  }

  // ── Routes protégées ───────────────────────────────────────
  @UseGuards(JwtAuthGuard)
  @Post(':commandeId/initier')
  @HttpCode(HttpStatus.OK)
  initier(
    @Request() req: any,
    @Param('commandeId', ParseIntPipe) commandeId: number,
  ) {
    return this.paiementsService.initierPaiement(req.user.id, commandeId);
  }

  @UseGuards(JwtAuthGuard)
  @Post(':commandeId/confirmer')
  @HttpCode(HttpStatus.OK)
  confirmer(
    @Request() req: any,
    @Param('commandeId', ParseIntPipe) commandeId: number,
    @Body() body: { transactionId: string },
  ) {
    return this.paiementsService.confirmerPaiement(
      req.user.id,
      commandeId,
      body.transactionId,
    );
  }

  @UseGuards(JwtAuthGuard)
  @Post(':commandeId/reception')
  @HttpCode(HttpStatus.OK)
  reception(
    @Request() req: any,
    @Param('commandeId', ParseIntPipe) commandeId: number,
  ) {
    return this.paiementsService.confirmerReception(req.user.id, commandeId);
  }

  // ── Portefeuille ───────────────────────────────────────────

  @UseGuards(JwtAuthGuard)
  @Get('portefeuille')
  getPortefeuille(@Request() req: any) {
    return this.paiementsService.getMonPortefeuille(req.user.id);
  }

  @UseGuards(JwtAuthGuard)
  @Post('retrait')
  @HttpCode(HttpStatus.OK)
  retrait(
    @Request() req: any,
    @Body() body: { montant: number; telephone: string },
  ) {
    return this.paiementsService.demanderRetrait(
      req.user.id,
      body.montant,
      body.telephone,
    );
  }
}
