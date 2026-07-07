import {
  Controller,
  Post,
  Get,
  Body,
  UseGuards,
  Request,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { ChatbotService, MessageHistory } from './chatbot.service';

class QuestionDto {
  question: string;
  historique: MessageHistory[]; // historique de la session (géré côté frontend)
}

@Controller('chatbot')
@UseGuards(JwtAuthGuard) // Uniquement les producteurs connectés
export class ChatbotController {
  constructor(private readonly chatbotService: ChatbotService) {}

  /**
   * POST /chatbot/question
   * Corps : { question: string, historique: MessageHistory[] }
   * Retour : { reponse: string, questionsRestantes: number }
   */
  @Post('question')
  async poserQuestion(@Body() body: QuestionDto, @Request() req) {
    const utilisateurId: number = req.user.id;
    return this.chatbotService.poserQuestion(
      utilisateurId,
      body.question,
      body.historique ?? [],
    );
  }

  /**
   * GET /chatbot/quota
   * Retour : { questionsRestantes: number }
   */
  @Get('quota')
  getQuota(@Request() req) {
    const utilisateurId: number = req.user.id;
    return {
      questionsRestantes: this.chatbotService.getQuestionsRestantes(utilisateurId),
    };
  }
}
