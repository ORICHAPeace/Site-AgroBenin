import { Module } from '@nestjs/common';
import { ConseillsController } from './conseils.controller';
import { PrismaModule } from '../prisma/prisma.module';

@Module({
  imports: [PrismaModule],
  controllers: [ConseillsController],
})
export class ConseillsModule {}
