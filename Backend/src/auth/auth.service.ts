import { Injectable, ConflictException, UnauthorizedException, BadRequestException, NotFoundException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../prisma/prisma.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { SmsService } from './sms.service';
import * as bcrypt from 'bcrypt';
import { Role } from '@prisma/client';

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
    private smsService: SmsService,
  ) {}

  async register(dto: RegisterDto) {
    // Vérifier unicité téléphone
    const existingTel = await this.prisma.utilisateur.findUnique({
      where: { telephone: dto.telephone },
    });
    if (existingTel) throw new ConflictException('Numéro de téléphone déjà utilisé');

    // Vérifier unicité email si fourni
    if (dto.email) {
      const existingEmail = await this.prisma.utilisateur.findUnique({
        where: { email: dto.email },
      });
      if (existingEmail) throw new ConflictException('Email déjà utilisé');
    }

    const hashedPassword = await bcrypt.hash(dto.password, 10);

    const user = await this.prisma.utilisateur.create({
      data: {
        nom: dto.nom,
        prenom: dto.prenom,
        email: dto.email ?? undefined,
        password: hashedPassword,
        telephone: dto.telephone,
        sexe: dto.sexe,
        adresse: dto.adresse,
        dateNaissance: dto.dateNaissance ? new Date(dto.dateNaissance) : null,
        photo: dto.photo,
        photoVerification: dto.photoVerification,
        role: dto.role,

        ...(dto.role === Role.acheteur && {
          acheteur: { create: { panier: { create: {} } } },
        }),
        ...(dto.role === Role.producteur && {
          producteur: { create: { carteIdentite: dto.carteIdentite } },
        }),
        ...(dto.role === Role.administrateur && {
          admin: { create: {} },
        }),
      },
    });

    // Générer OTP
    const otpCode = Math.floor(100000 + Math.random() * 900000).toString();
    const otpExpiry = new Date(Date.now() + 10 * 60 * 1000); // expire dans 10 min

    await this.prisma.utilisateur.update({
      where: { id: user.id },
      data: { otpCode, otpExpiry },
    });

    await this.smsService.sendOtp(dto.telephone!, otpCode);

    return { message: 'Code OTP envoyé par SMS', userId: user.id };
  }

  async verifyOtp(userId: number, code: string) {
    const user = await this.prisma.utilisateur.findUnique({ where: { id: userId } });

    if (!user || !user.otpCode || !user.otpExpiry)
      throw new BadRequestException('OTP invalide');

    if (new Date() > user.otpExpiry)
      throw new BadRequestException('OTP expiré');

    if (user.otpCode !== code)
      throw new BadRequestException('Code incorrect');

    await this.prisma.utilisateur.update({
      where: { id: userId },
      data: { isVerified: true, otpCode: null, otpExpiry: null },
    });

    return { message: 'Compte vérifié avec succès' };
  }

  async login(dto: LoginDto) {
    const user = await this.prisma.utilisateur.findFirst({
      where: { telephone: dto.telephone },
      include: { producteur: true },
    });

    if (!user) throw new UnauthorizedException('Identifiants incorrects');

    if (!user.isVerified) throw new UnauthorizedException('Compte non vérifié. Vérifiez votre téléphone.');

    if ((user as any).isDisabled) throw new UnauthorizedException('Votre compte a été désactivé. Contactez le support.');

    // Bloquer les producteurs dont l'inscription n'a pas encore été approuvée par l'admin
    if (user.role === Role.producteur && user.producteur && !user.producteur.approvedByAdmin) {
      throw new UnauthorizedException('Votre inscription est en attente de validation par un administrateur.');
    }

    const valid = await bcrypt.compare(dto.password, user.password);
    if (!valid) throw new UnauthorizedException('Identifiants incorrects');

    const token = this.generateToken(user.id, user.telephone ?? '', user.role);
    return { user: this.sanitize(user), token };
  }

  private generateToken(id: number, telephone: string, role: Role) {
    return this.jwtService.sign({ sub: id, telephone, role });
  }

  private sanitize(user: any) {
    const { password, otpCode, otpExpiry, ...rest } = user;
    return rest;
  }

  // ── MISE À JOUR PROFIL ────────────────────────────────────

  async updateProfil(userId: number, dto: {
    prenom?: string;
    nom?: string;
    telephone?: string;
    adresse?: string;
    email?: string;
    sexe?: string;
    photo?: string;
  }) {
    const user = await this.prisma.utilisateur.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException('Utilisateur introuvable');

    // Vérifier unicité email si modifié
    if (dto.email && dto.email !== user.email) {
      const existing = await this.prisma.utilisateur.findUnique({ where: { email: dto.email } });
      if (existing) throw new ConflictException('Email déjà utilisé par un autre compte');
    }

    const updated = await this.prisma.utilisateur.update({
      where: { id: userId },
      data: {
        ...(dto.prenom    && { prenom: dto.prenom }),
        ...(dto.nom       && { nom: dto.nom }),
        ...(dto.telephone && { telephone: dto.telephone }),
        ...(dto.adresse   !== undefined && { adresse: dto.adresse }),
        ...(dto.email     !== undefined && { email: dto.email || null }),
        ...(dto.sexe      !== undefined && { sexe: dto.sexe || null }),
        ...(dto.photo     !== undefined && { photo: dto.photo }),
      },
    });

    return this.sanitize(updated);
  }

  // ── CHANGEMENT MOT DE PASSE ───────────────────────────────

  async updatePassword(userId: number, dto: {
    ancienMotDePasse: string;
    nouveauMotDePasse: string;
  }) {
    const user = await this.prisma.utilisateur.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException('Utilisateur introuvable');

    const valid = await bcrypt.compare(dto.ancienMotDePasse, user.password);
    if (!valid) throw new BadRequestException('Mot de passe actuel incorrect');

    if (dto.nouveauMotDePasse.length < 6) {
      throw new BadRequestException('Le nouveau mot de passe doit contenir au moins 6 caractères');
    }

    const hashed = await bcrypt.hash(dto.nouveauMotDePasse, 10);
    await this.prisma.utilisateur.update({
      where: { id: userId },
      data: { password: hashed },
    });

    return { message: 'Mot de passe mis à jour avec succès' };
  }
}
