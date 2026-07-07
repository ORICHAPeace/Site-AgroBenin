import {
  Controller,
  Post,
  Patch,
  Delete,
  Get,
  Body,
  Param,
  ParseIntPipe,
  UseGuards,
  Request,
} from '@nestjs/common';
import { AvisService } from './avis.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@Controller('avis')
export class AvisController {
  constructor(private readonly avisService: AvisService) {}

  // ── ROUTES PUBLIQUES ───────────────────────────────────────

  // GET /avis/producteur/:userId
  // Retourne la réputation agrégée d'un producteur (tous ses avis).
  // :userId = l'id de l'utilisateur (table Utilisateur), pas l'id Producteur.
  @Get('producteur/:userId')
  avisParProducteur(@Param('userId', ParseIntPipe) userId: number) {
    return this.avisService.avisParProducteur(userId);
  }

  // ── ROUTES AUTHENTIFIÉES ───────────────────────────────────

  // GET /avis/mes-avis — avis que j'ai laissés
  @UseGuards(JwtAuthGuard)
  @Get('mes-avis')
  mesAvis(@Request() req: any) {
    return this.avisService.mesAvis(req.user.id);
  }

  // GET /avis/avis-recus — avis reçus sur mon service (producteur connecté)
  @UseGuards(JwtAuthGuard)
  @Get('avis-recus')
  avisRecus(@Request() req: any) {
    return this.avisService.avisRecus(req.user.id);
  }

  // POST /avis — créer un avis sur un producteur
  @UseGuards(JwtAuthGuard)
  @Post()
  creerAvis(
    @Request() req: any,
    @Body()
    body: {
      producteurId: number;
      commandeId: number;
      note: number;
      commentaire?: string;
    },
  ) {
    return this.avisService.creerAvis(req.user.id, body);
  }

  // PATCH /avis/:id — modifier son avis
  @UseGuards(JwtAuthGuard)
  @Patch(':id')
  modifierAvis(
    @Request() req: any,
    @Param('id', ParseIntPipe) id: number,
    @Body() body: { note?: number; commentaire?: string },
  ) {
    return this.avisService.modifierAvis(req.user.id, id, body);
  }

  // DELETE /avis/:id — supprimer son avis
  @UseGuards(JwtAuthGuard)
  @Delete(':id')
  supprimerAvis(
    @Request() req: any,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.avisService.supprimerAvis(req.user.id, id);
  }
}
