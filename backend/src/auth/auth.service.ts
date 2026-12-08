import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Role, SellerStatus } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { randomBytes } from 'crypto';
import { Response } from 'express';
import { PrismaService } from '../prisma/prisma.service';
import { JwtPayload } from './auth.types';
import { LoginDto } from './dto/login.dto';
import { RegisterAffiliateDto } from './dto/register-affiliate.dto';
import { RegisterSellerDto } from './dto/register-seller.dto';
import {
  ACCESS_TOKEN_COOKIE,
  REFRESH_TOKEN_COOKIE,
} from './guards/jwt-auth.guard';

const BCRYPT_SALT_ROUNDS = 12;
const ACCESS_TOKEN_MAX_AGE_MS = 60 * 60 * 1000; // 1 jam
const REFRESH_TOKEN_MAX_AGE_MS = 14 * 24 * 60 * 60 * 1000; // 14 hari
const REFERRAL_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  async login(dto: LoginDto, res: Response) {
    const normalizedEmail = dto.email.trim().toLowerCase();

    const user = await this.prisma.user.findUnique({
      where: { email: normalizedEmail },
      include: {
        seller: {
          select: {
            id: true,
            storeName: true,
            slug: true,
            status: true,
            verifiedBadge: true,
          },
        },
        affiliate: {
          select: {
            id: true,
            referralCode: true,
          },
        },
      },
    });

    if (!user) {
      throw new UnauthorizedException('Email atau kata sandi salah');
    }

    const passwordValid = await bcrypt.compare(dto.password, user.passwordHash);
    if (!passwordValid) {
      throw new UnauthorizedException('Email atau kata sandi salah');
    }

    const payload: JwtPayload = {
      sub: user.id,
      email: user.email,
      role: user.role,
      ...(user.seller ? { sellerId: user.seller.id } : {}),
      ...(user.affiliate ? { affiliateId: user.affiliate.id } : {}),
    };

    await this.attachAuthCookies(res, payload);

    return {
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        locale: user.locale,
        seller: user.seller ?? null,
        affiliate: user.affiliate ?? null,
      },
    };
  }

  async registerSeller(dto: RegisterSellerDto, res: Response) {
    const normalizedEmail = dto.email.trim().toLowerCase();

    const existingUser = await this.prisma.user.findUnique({
      where: { email: normalizedEmail },
      select: { id: true },
    });
    if (existingUser) {
      throw new ConflictException('Email sudah terdaftar');
    }

    const passwordHash = await bcrypt.hash(dto.password, BCRYPT_SALT_ROUNDS);
    const slug = await this.generateUniqueStoreSlug(dto.storeName);

    const created = await this.prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          email: normalizedEmail,
          passwordHash,
          name: dto.ownerName.trim(),
          role: Role.SELLER,
          locale: dto.locale ?? 'id',
        },
      });

      const seller = await tx.seller.create({
        data: {
          userId: user.id,
          storeName: dto.storeName.trim(),
          slug,
          status: SellerStatus.PENDING,
          verifiedBadge: false,
        },
        select: {
          id: true,
          storeName: true,
          slug: true,
          status: true,
          verifiedBadge: true,
        },
      });

      return { user, seller };
    });

    const payload: JwtPayload = {
      sub: created.user.id,
      email: created.user.email,
      role: created.user.role,
      sellerId: created.seller.id,
    };

    await this.attachAuthCookies(res, payload);

    return {
      user: {
        id: created.user.id,
        email: created.user.email,
        name: created.user.name,
        role: created.user.role,
        locale: created.user.locale,
        seller: created.seller,
      },
    };
  }

  async registerAffiliate(dto: RegisterAffiliateDto, res: Response) {
    const normalizedEmail = dto.email.trim().toLowerCase();

    const existingUser = await this.prisma.user.findUnique({
      where: { email: normalizedEmail },
      select: { id: true },
    });
    if (existingUser) {
      throw new ConflictException('Email sudah terdaftar');
    }

    let referralCode: string;
    if (dto.referralCode) {
      referralCode = dto.referralCode.trim().toUpperCase();
      const existingCode = await this.prisma.affiliate.findUnique({
        where: { referralCode },
        select: { id: true },
      });
      if (existingCode) {
        throw new ConflictException('Kode referral sudah digunakan');
      }
    } else {
      referralCode = await this.generateUniqueReferralCode();
    }

    const passwordHash = await bcrypt.hash(dto.password, BCRYPT_SALT_ROUNDS);

    const created = await this.prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          email: normalizedEmail,
          passwordHash,
          name: dto.name.trim(),
          role: Role.AFFILIATE,
          locale: dto.locale ?? 'id',
        },
      });

      const affiliate = await tx.affiliate.create({
        data: {
          userId: user.id,
          referralCode,
        },
        select: {
          id: true,
          referralCode: true,
        },
      });

      return { user, affiliate };
    });

    const payload: JwtPayload = {
      sub: created.user.id,
      email: created.user.email,
      role: created.user.role,
      affiliateId: created.affiliate.id,
    };

    await this.attachAuthCookies(res, payload);

    return {
      user: {
        id: created.user.id,
        email: created.user.email,
        name: created.user.name,
        role: created.user.role,
        locale: created.user.locale,
        affiliate: created.affiliate,
      },
    };
  }

  logout(res: Response) {
    const baseOptions = this.getCookieBaseOptions();
    res.clearCookie(ACCESS_TOKEN_COOKIE, baseOptions);
    res.clearCookie(REFRESH_TOKEN_COOKIE, baseOptions);

    return { message: 'Berhasil keluar' };
  }

  private async attachAuthCookies(res: Response, payload: JwtPayload) {
    const accessSecret =
      this.configService.get<string>('JWT_ACCESS_SECRET') ||
      'dev-access-secret';
    const refreshSecret =
      this.configService.get<string>('JWT_REFRESH_SECRET') ||
      'dev-refresh-secret';

    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(payload, {
        secret: accessSecret,
        expiresIn: '1h',
      }),
      this.jwtService.signAsync(
        { sub: payload.sub, role: payload.role },
        {
          secret: refreshSecret,
          expiresIn: '14d',
        },
      ),
    ]);

    const baseOptions = this.getCookieBaseOptions();

    res.cookie(ACCESS_TOKEN_COOKIE, accessToken, {
      ...baseOptions,
      maxAge: ACCESS_TOKEN_MAX_AGE_MS,
    });

    res.cookie(REFRESH_TOKEN_COOKIE, refreshToken, {
      ...baseOptions,
      maxAge: REFRESH_TOKEN_MAX_AGE_MS,
    });
  }

  private getCookieBaseOptions() {
    const isProduction =
      this.configService.get<string>('NODE_ENV') === 'production';

    return {
      httpOnly: true,
      secure: isProduction,
      sameSite: 'lax' as const,
      path: '/',
    };
  }

  private async generateUniqueStoreSlug(storeName: string): Promise<string> {
    const base = storeName
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 120);

    const slugBase = base || 'toko';
    const existing = await this.prisma.seller.findUnique({
      where: { slug: slugBase },
      select: { id: true },
    });

    if (!existing) {
      return slugBase;
    }

    for (let i = 0; i < 5; i += 1) {
      const suffix = randomBytes(3).toString('hex');
      const candidate = `${slugBase}-${suffix}`;
      const taken = await this.prisma.seller.findUnique({
        where: { slug: candidate },
        select: { id: true },
      });
      if (!taken) {
        return candidate;
      }
    }

    return `${slugBase}-${Date.now().toString(36)}`;
  }

  private async generateUniqueReferralCode(): Promise<string> {
    for (let i = 0; i < 10; i += 1) {
      const bytes = randomBytes(8);
      let code = '';
      for (let j = 0; j < 8; j += 1) {
        code += REFERRAL_ALPHABET[bytes[j] % REFERRAL_ALPHABET.length];
      }
      const existing = await this.prisma.affiliate.findUnique({
        where: { referralCode: code },
        select: { id: true },
      });
      if (!existing) {
        return code;
      }
    }

    return `LG${Date.now().toString(36).toUpperCase()}`;
  }
}
