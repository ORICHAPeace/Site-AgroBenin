import { Controller, Get, Post, Patch, Delete, Param, ParseIntPipe, Body, UseGuards, HttpCode, HttpStatus, BadRequestException, Request, Query } from '@nestjs/common';
import { AdminService } from './admin.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';

@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('administrateur')
@Controller('admin')
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  // Dashboard
  @Get('stats')
  getStats(
    @Query('debut') debut?: string,
    @Query('fin')   fin?: string,
  ) {
    return this.adminService.getStats(
      debut ? new Date(debut) : undefined,
      fin   ? new Date(fin)   : undefined,
    );
  }

  // Utilisateurs
  @Get('utilisateurs')
  getUtilisateurs() {
    return this.adminService.getUtilisateurs();
  }

  @Patch('utilisateurs/:id/valider')
  validerProducteur(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: { action: 'valider' | 'rejeter' | 'activer' | 'desactiver' },
  ) {
    return this.adminService.validerProducteur(id, body.action);
  }

  // Commandes (lecture seule)
  @Get('commandes')
  getCommandes() {
    return this.adminService.getCommandes();
  }

  // Offres / Produits (lecture seule)
  @Get('offres')
  getOffres() {
    return this.adminService.getOffres();
  }

  // ── PRODUITS (CRUD) ──────────────────────────────────────────

  @Get('produits')
  getProduits() {
    return this.adminService.getProduits();
  }

  @Post('produits')
  createProduit(@Body() body: { nom: string; description?: string; categorieId: number }) {
    return this.adminService.createProduit(body);
  }

  @Patch('produits/:id')
  updateProduit(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: { nom?: string; description?: string; categorieId?: number },
  ) {
    return this.adminService.updateProduit(id, body);
  }

  @Delete('produits/:id')
  @HttpCode(HttpStatus.OK)
  async deleteProduit(@Param('id', ParseIntPipe) id: number) {
    try {
      return await this.adminService.deleteProduit(id);
    } catch (e: any) {
      throw new BadRequestException(e.message);
    }
  }

  @Get('produits/:id/offres')
  getOffresDuProduit(@Param('id', ParseIntPipe) id: number) {
    return this.adminService.getOffresDuProduit(id);
  }

  // Catégories (CRUD)
  @Get('categories')
  getCategories() {
    return this.adminService.getCategories();
  }

  @Get('categories/en-attente')
  getCategoriesEnAttente() {
    return this.adminService.getCategoriesEnAttente();
  }

  @Patch('categories/:id/approuver')
  approuverCategorie(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: { approuver: boolean },
  ) {
    return this.adminService.approuverCategorie(id, body.approuver);
  }

  @Patch('produits/:id/approuver')
  approuverProduit(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: { approuver: boolean },
  ) {
    return this.adminService.approuverProduit(id, body.approuver);
  }

  @Post('categories')
  createCategorie(@Body() body: { libelle: string; description?: string; image?: string }) {
    return this.adminService.createCategorie(body);
  }

  @Patch('categories/:id')
  updateCategorie(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: { libelle?: string; description?: string; image?: string },
  ) {
    return this.adminService.updateCategorie(id, body);
  }

  @Delete('categories/:id')
  @HttpCode(HttpStatus.OK)
  async deleteCategorie(@Param('id', ParseIntPipe) id: number) {
    try {
      return await this.adminService.deleteCategorie(id);
    } catch (e: any) {
      throw new BadRequestException(e.message);
    }
  }

  // Conseils agricoles (CRUD admin)
  @Get('conseils')
  getConseils() {
    return this.adminService.getConseils();
  }

  @Post('conseils')
  createConseil(
    @Request() req: any,
    @Body() body: { titre: string; culture: string; type: string; contenu: string },
  ) {
    return this.adminService.createConseil(req.user.id, body);
  }

  @Patch('conseils/:id')
  updateConseil(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: { titre?: string; culture?: string; type?: string; contenu?: string },
  ) {
    return this.adminService.updateConseil(id, body);
  }

  @Delete('conseils/:id')
  @HttpCode(HttpStatus.OK)
  deleteConseil(@Param('id', ParseIntPipe) id: number) {
    return this.adminService.deleteConseil(id);
  }
}
