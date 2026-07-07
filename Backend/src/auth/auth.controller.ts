import { Controller, Post, Patch, Body, HttpCode, HttpStatus, UseGuards, Request } from '@nestjs/common';
import { AuthService } from './auth.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { JwtAuthGuard } from './jwt-auth.guard';

@Controller('auth')
export class AuthController {
  constructor(private authService: AuthService) {}

  @Post('register')
  register(@Body() dto: RegisterDto) {
    return this.authService.register(dto);
  }

  @Post('verify-otp')
  @HttpCode(HttpStatus.OK)
  verifyOtp(@Body() body: { userId: number; code: string }) {
    return this.authService.verifyOtp(body.userId, body.code);
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  login(@Body() dto: LoginDto) {
    return this.authService.login(dto);
  }

  @UseGuards(JwtAuthGuard)
  @Patch('profil')
  updateProfil(
    @Request() req: any,
    @Body() body: { prenom?: string; nom?: string; telephone?: string; adresse?: string; photo?: string },
  ) {
    return this.authService.updateProfil(req.user.id, body);
  }

  @UseGuards(JwtAuthGuard)
  @Patch('mot-de-passe')
  @HttpCode(HttpStatus.OK)
  updatePassword(
    @Request() req: any,
    @Body() body: { ancienMotDePasse: string; nouveauMotDePasse: string },
  ) {
    return this.authService.updatePassword(req.user.id, body);
  }
}
