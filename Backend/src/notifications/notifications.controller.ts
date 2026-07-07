import {
  Controller, Get, Patch, Delete,
  Param, ParseIntPipe, UseGuards, Request, HttpCode, HttpStatus,
  Logger,
} from '@nestjs/common';
import { NotificationsService } from './notifications.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@UseGuards(JwtAuthGuard)
@Controller('notifications')
export class NotificationsController {
  private readonly logger = new Logger(NotificationsController.name);

  constructor(private readonly notificationsService: NotificationsService) {}

  // GET /notifications — mes notifications
  @Get()
  async mesNotifications(@Request() req: any) {
    try {
      return await this.notificationsService.mesNotifications(req.user.id);
    } catch (err) {
      this.logger.error('mesNotifications error', err);
      throw err;
    }
  }

  // DELETE /notifications — supprimer toutes (doit être AVANT :id)
  @Delete()
  @HttpCode(HttpStatus.OK)
  async toutSupprimer(@Request() req: any) {
    try {
      return await this.notificationsService.toutSupprimer(req.user.id);
    } catch (err) {
      this.logger.error('toutSupprimer error', err);
      throw err;
    }
  }

  // PATCH /notifications/tout-lire — marquer toutes comme lues
  @Patch('tout-lire')
  @HttpCode(HttpStatus.OK)
  toutMarquerLu(@Request() req: any) {
    return this.notificationsService.toutMarquerLu(req.user.id);
  }

  // PATCH /notifications/:id/lire — marquer une notif comme lue
  @Patch(':id/lire')
  @HttpCode(HttpStatus.OK)
  marquerLue(
    @Request() req: any,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.notificationsService.marquerLue(req.user.id, id);
  }

  // DELETE /notifications/:id — supprimer une notif
  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  supprimer(
    @Request() req: any,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.notificationsService.supprimer(req.user.id, id);
  }
}
