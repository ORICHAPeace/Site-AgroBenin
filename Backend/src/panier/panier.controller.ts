import { Controller, Get, Post, Patch, Delete, Body, Param, ParseIntPipe, UseGuards, Request } from '@nestjs/common';
import { PanierService } from './panier.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@UseGuards(JwtAuthGuard)
@Controller('panier')
export class PanierController {
  constructor(private readonly panierService: PanierService) {}

  @Get()
  getMonPanier(@Request() req: any) {
    return this.panierService.getMonPanier(req.user.id);
  }

  @Post('ajouter')
  ajouter(@Request() req: any, @Body() body: { offreId: number; qte: number }) {
    return this.panierService.ajouterAuPanier(req.user.id, body.offreId, body.qte);
  }

  @Patch('modifier/:offreId')
  modifier(
    @Request() req: any,
    @Param('offreId', ParseIntPipe) offreId: number,
    @Body() body: { qte: number },
  ) {
    return this.panierService.modifierQuantite(req.user.id, offreId, body.qte);
  }

  @Delete('supprimer/:offreId')
  supprimer(@Request() req: any, @Param('offreId', ParseIntPipe) offreId: number) {
    return this.panierService.supprimerDuPanier(req.user.id, offreId);
  }

  @Delete('vider')
  vider(@Request() req: any) {
    return this.panierService.viderPanier(req.user.id);
  }
}
