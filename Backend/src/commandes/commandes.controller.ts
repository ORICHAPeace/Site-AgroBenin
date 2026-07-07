import {
  Controller, Post, Get, Patch,
  Body, Param, ParseIntPipe, UseGuards, Request, Query,
} from '@nestjs/common';
import { CommandesService } from './commandes.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@UseGuards(JwtAuthGuard)
@Controller('commandes')
export class CommandesController {
  constructor(private readonly commandesService: CommandesService) {}

  // ── ACHETEUR ────────────────────────────────────────────────

  @Post()
  passerCommande(
    @Request() req: any,
    @Body() body: {
      adresseLivraison: string;
      destinataire: string;
      telephone: string;
      coords?: { lat: number; lng: number };
      offreIds?: number[];
    },
  ) {
    return this.commandesService.passerCommande(req.user.id, body);
  }

  @Get('mes-commandes')
  mesCommandes(@Request() req: any) {
    return this.commandesService.mesCommandes(req.user.id);
  }

  // ── VENDEUR ─────────────────────────────────────────────────
  // These must be declared BEFORE the generic /:id route to avoid
  // "vendeur" being parsed as an integer param and causing a 500.

  @Get('vendeur/liste')
  commandesVendeur(@Request() req: any) {
    return this.commandesService.commandesVendeur(req.user.id);
  }

  @Get('vendeur/stats')
  statsVentes(
    @Request() req: any,
    @Query('debut') debut?: string,
    @Query('fin') fin?: string,
  ) {
    return this.commandesService.statsVentes(req.user.id, debut, fin);
  }

  @Get('vendeur/:id')
  getCommandeVendeur(
    @Request() req: any,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.commandesService.getCommandeVendeur(req.user.id, id);
  }

  // ── ACHETEUR (generic :id last) ──────────────────────────────

  @Get(':id')
  getCommande(@Request() req: any, @Param('id', ParseIntPipe) id: number) {
    return this.commandesService.getCommande(req.user.id, id);
  }

  @Patch(':id/statut')
  validerCommande(
    @Request() req: any,
    @Param('id', ParseIntPipe) id: number,
    @Body() body: {
      statut: 'validee' | 'rejetee';
      fraisLivraison?: number;
      dateLivraison?: string;
      raisonRejet?: string;
    },
  ) {
    return this.commandesService.validerCommande(
      req.user.id, id, body.statut, body.fraisLivraison, body.dateLivraison, body.raisonRejet,
    );
  }
}
