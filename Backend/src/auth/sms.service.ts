import { Injectable, Logger } from '@nestjs/common';
import AfricasTalking from 'africastalking';

@Injectable()
export class SmsService {
  private readonly logger = new Logger(SmsService.name);
  private sms: any;

  constructor() {
    const client = AfricasTalking({
      apiKey: process.env.AT_API_KEY!,
      username: process.env.AT_USERNAME!,
    });
    this.sms = client.SMS;
  }

  async sendOtp(telephone: string, code: string): Promise<void> {
    // Normaliser le numéro au format international (+229...)
    const normalized = telephone.startsWith('+')
      ? telephone
      : `+229${telephone.replace(/^0/, '')}`;

    // En développement, afficher le code dans les logs
    this.logger.log(`[DEV] OTP pour ${normalized} : ${code}`);

    try {
      await this.sms.send({
        to: [normalized],
        message: `Votre code de vérification AgroBenin est : ${code}`,
        from: 'AgroBenin',
      });
    } catch (error) {
      this.logger.error(`Erreur envoi SMS: ${error.message}`);
    }
  }
}
