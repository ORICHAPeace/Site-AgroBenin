import {
  Controller, Get, Post, Patch, Delete,
  Body, Param, ParseIntPipe, Query, UseGuards, Request,
} from '@nestjs/common';
import { OffresService } from './offres.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@Controller('offres')
export class OffresController {
  constructor(private readonly offresService: OffresService) {}

  // Public — catalogue marketplace
  @Get()
  findAll(@Query('categorieId') categorieId?: string) {
    return this.offresService.findAll(
      categorieId ? parseInt(categorieId) : undefined,
    );
  }

  // Protégé — offres du producteur connecté
  @UseGuards(JwtAuthGuard)
  @Get('mes-offres')
  mesOffres(@Request() req: any) {
    return this.offresService.mesOffres(req.user.id);
  }

  @UseGuards(JwtAuthGuard)
  @Post()
  create(@Request() req: any, @Body() dto: any) {
    return this.offresService.create(req.user.id, dto);
  }

  @UseGuards(JwtAuthGuard)
  @Patch(':id')
  update(
    @Request() req: any,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: any,
  ) {
    return this.offresService.update(req.user.id, id, dto);
  }

  @UseGuards(JwtAuthGuard)
  @Delete(':id')
  remove(@Request() req: any, @Param('id', ParseIntPipe) id: number) {
    return this.offresService.remove(req.user.id, id);
  }
}
