import { ConflictException, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Role, SellerStatus } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { Response } from 'express';
import { PrismaService } from '../prisma/prisma.service';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  let service: AuthService;
  let prisma: {
    user: { findUnique: jest.Mock; create: jest.Mock };
    seller: { findUnique: jest.Mock; create: jest.Mock };
    affiliate: { findUnique: jest.Mock; create: jest.Mock };
    $transaction: jest.Mock;
  };
  let jwtService: { signAsync: jest.Mock };
  let res: { cookie: jest.Mock; clearCookie: jest.Mock };

  beforeEach(() => {
    prisma = {
      user: { findUnique: jest.fn(), create: jest.fn() },
      seller: { findUnique: jest.fn(), create: jest.fn() },
      affiliate: { findUnique: jest.fn(), create: jest.fn() },
      $transaction: jest.fn(async (cb) => cb(prisma)),
    };

    jwtService = {
      signAsync: jest.fn().mockResolvedValue('mock-jwt-token'),
    };

    const configService = {
      get: jest.fn((key: string) => {
        if (key === 'JWT_ACCESS_SECRET') return 'test-access-secret';
        if (key === 'JWT_REFRESH_SECRET') return 'test-refresh-secret';
        if (key === 'NODE_ENV') return 'test';
        return undefined;
      }),
    } as unknown as ConfigService;

    res = {
      cookie: jest.fn(),
      clearCookie: jest.fn(),
    };

    service = new AuthService(
      prisma as unknown as PrismaService,
      jwtService as unknown as JwtService,
      configService,
    );
  });

  it('should register a new seller with bcrypt cost >= 12 and set httpOnly cookies', async () => {
    prisma.user.findUnique.mockResolvedValue(null);
    prisma.seller.findUnique.mockResolvedValue(null);
    prisma.user.create.mockResolvedValue({
      id: 1,
      email: 'toko@contoh.id',
      name: 'Budi Santoso',
      role: Role.SELLER,
      locale: 'id',
    });
    prisma.seller.create.mockResolvedValue({
      id: 10,
      storeName: 'Toko Digital Budi',
      slug: 'toko-digital-budi',
      status: SellerStatus.PENDING,
      verifiedBadge: false,
    });

    const result = await service.registerSeller(
      {
        email: 'Toko@Contoh.id',
        password: 'password123',
        storeName: 'Toko Digital Budi',
        ownerName: 'Budi Santoso',
      },
      res as unknown as Response,
    );

    expect(result.user.role).toBe(Role.SELLER);
    expect(result.user.seller.slug).toBe('toko-digital-budi');

    const createUserArg = prisma.user.create.mock.calls[0][0].data;
    expect(createUserArg.email).toBe('toko@contoh.id');
    expect(bcrypt.getRounds(createUserArg.passwordHash)).toBeGreaterThanOrEqual(
      12,
    );

    expect(res.cookie).toHaveBeenCalledTimes(2);
    expect(res.cookie).toHaveBeenCalledWith(
      'access_token',
      'mock-jwt-token',
      expect.objectContaining({ httpOnly: true, sameSite: 'lax' }),
    );
    expect(res.cookie).toHaveBeenCalledWith(
      'refresh_token',
      'mock-jwt-token',
      expect.objectContaining({ httpOnly: true, sameSite: 'lax' }),
    );
  });

  it('should throw ConflictException when seller email already exists', async () => {
    prisma.user.findUnique.mockResolvedValue({ id: 1 });

    await expect(
      service.registerSeller(
        {
          email: 'ada@contoh.id',
          password: 'password123',
          storeName: 'Toko Ada',
          ownerName: 'Ada',
        },
        res as unknown as Response,
      ),
    ).rejects.toThrow(ConflictException);
  });

  it('should register an affiliate and normalize referral code to uppercase', async () => {
    prisma.user.findUnique.mockResolvedValue(null);
    prisma.affiliate.findUnique.mockResolvedValue(null);
    prisma.user.create.mockResolvedValue({
      id: 2,
      email: 'aff@contoh.id',
      name: 'Sari',
      role: Role.AFFILIATE,
      locale: 'id',
    });
    prisma.affiliate.create.mockResolvedValue({
      id: 5,
      referralCode: 'SARI2026',
    });

    const result = await service.registerAffiliate(
      {
        email: 'aff@contoh.id',
        password: 'password123',
        name: 'Sari',
        referralCode: 'sari2026',
      },
      res as unknown as Response,
    );

    expect(result.user.role).toBe(Role.AFFILIATE);
    expect(result.user.affiliate.referralCode).toBe('SARI2026');
    expect(res.cookie).toHaveBeenCalledTimes(2);
  });

  it('should authenticate valid credentials and set cookies', async () => {
    const hash = await bcrypt.hash('rahasia123', 12);
    prisma.user.findUnique.mockResolvedValue({
      id: 3,
      email: 'admin@lootgim.id',
      passwordHash: hash,
      name: 'Administrator',
      role: Role.ADMIN,
      locale: 'id',
      seller: null,
      affiliate: null,
    });

    const result = await service.login(
      { email: 'admin@lootgim.id', password: 'rahasia123' },
      res as unknown as Response,
    );

    expect(result.user.role).toBe(Role.ADMIN);
    expect(res.cookie).toHaveBeenCalledTimes(2);
  });

  it('should reject invalid password on login', async () => {
    const hash = await bcrypt.hash('rahasia123', 12);
    prisma.user.findUnique.mockResolvedValue({
      id: 3,
      email: 'admin@lootgim.id',
      passwordHash: hash,
      name: 'Administrator',
      role: Role.ADMIN,
      locale: 'id',
      seller: null,
      affiliate: null,
    });

    await expect(
      service.login(
        { email: 'admin@lootgim.id', password: 'salahpassword' },
        res as unknown as Response,
      ),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('should clear auth cookies on logout', () => {
    const result = service.logout(res as unknown as Response);
    expect(result).toEqual({ message: 'Berhasil keluar' });
    expect(res.clearCookie).toHaveBeenCalledWith(
      'access_token',
      expect.objectContaining({ httpOnly: true, path: '/' }),
    );
    expect(res.clearCookie).toHaveBeenCalledWith(
      'refresh_token',
      expect.objectContaining({ httpOnly: true, path: '/' }),
    );
  });
});
