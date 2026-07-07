import { Controller, Get, Query } from '@nestjs/common';
import { CategoriesService } from './categories.service';

@Controller('categories')
export class CategoriesController {
  constructor(private readonly categoriesService: CategoriesService) {}

  @Get()
  findAll() {
    return this.categoriesService.findAll();
  }

  @Get('produits')
  findProduits(@Query('categorieId') categorieId?: string) {
    return this.categoriesService.findProduits(
      categorieId ? parseInt(categorieId) : undefined,
    );
  }
}
