import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './auth/auth.module';
import { CategoriesModule } from './categories/categories.module';
import { OffresModule } from './offres/offres.module';
import { PanierModule } from './panier/panier.module';
import { CommandesModule } from './commandes/commandes.module';
import { AdminModule } from './admin/admin.module';
import { ConseillsModule } from './conseils/conseils.module';
import { AvisModule } from './avis/avis.module';
import { PaiementsModule } from './paiements/paiements.module';
import { NotificationsModule } from './notifications/notifications.module';
import { ChatbotModule } from './chatbot/chatbot.module'; // ← AJOUTÉ

@Module({
  imports: [
    ScheduleModule.forRoot(),
    PrismaModule,
    AuthModule,
    CategoriesModule,
    OffresModule,
    PanierModule,
    CommandesModule,
    AdminModule,
    ConseillsModule,
    AvisModule,
    PaiementsModule,
    NotificationsModule,
    ChatbotModule, // ← AJOUTÉ
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
