import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { ProductStatus, SellerStatus, VerifyMethod } from '@prisma/client';
import * as fs from 'fs/promises';
import * as path from 'path';
import { PrismaService } from '../prisma/prisma.service';
import { MAX_KTP_FILE_SIZE_BYTES, SellersService } from './sellers.service';

const VALID_PNG_BUFFER = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
]);

describe('SellersService', () => {
  let service: SellersService;
  let prisma: {
    seller: { findUnique: jest.Mock; update: jest.Mock };
    product: { updateMany: jest.Mock };
    $transaction: jest.Mock;
  };
  const createdFiles: string[] = [];

  beforeEach(() => {
    prisma = {
      seller: { findUnique: jest.fn(), update: jest.fn() },
      product: { updateMany: jest.fn() },
      $transaction: jest.fn(async (cb) => cb(prisma)),
    };
    service = new SellersService(prisma as unknown as PrismaService);
  });

  afterEach(async () => {
    while (createdFiles.length > 0) {
      const rel = createdFiles.pop();
      if (rel) {
        const target = path.resolve(process.cwd(), rel.replace(/^\//, ''));
        await fs.unlink(target).catch(() => {});
      }
    }
  });

  it('submits KTP verification, masks idNumber, and saves valid PNG file', async () => {
    prisma.seller.findUnique.mockResolvedValue({
      id: 1,
      status: SellerStatus.PENDING,
      idNumberMasked: null,
      idImageUrl: null,
      user: { name: 'Budi Santoso' },
    });
    prisma.seller.update.mockImplementation(async ({ data }) => ({
      id: 1,
      storeName: 'Toko Budi',
      slug: 'toko-budi',
      ...data,
    }));

    const mockFile = {
      mimetype: 'image/png',
      size: VALID_PNG_BUFFER.length,
      buffer: VALID_PNG_BUFFER,
    } as Express.Multer.File;

    const result = await service.submitVerification(
      10,
      {
        verifyMethod: VerifyMethod.KTP,
        idNumber: '3201010101011234',
        bankName: 'BCA',
        bankAccountNumber: '1234567890',
        bankAccountName: 'budi santoso',
      },
      mockFile,
    );

    createdFiles.push(result.idImageUrl!);
    expect(result.idNumberMasked).toBe('************1234');
    expect(result.idImageUrl).toMatch(/^\/uploads\/ktp\/.*\.png$/);
    expect(result.status).toBe(SellerStatus.PENDING);
  });

  it('rejects KTP upload when file exceeds 5 MB or is not JPG/PNG', async () => {
    prisma.seller.findUnique.mockResolvedValue({
      id: 1,
      status: SellerStatus.PENDING,
      user: { name: 'Budi Santoso' },
    });

    await expect(
      service.submitVerification(
        10,
        { verifyMethod: VerifyMethod.KTP, idNumber: '3201010101011234' },
        {
          mimetype: 'application/pdf',
          size: 100,
          buffer: Buffer.from('%PDF-1.4'),
        } as Express.Multer.File,
      ),
    ).rejects.toThrow(BadRequestException);

    await expect(
      service.submitVerification(
        10,
        { verifyMethod: VerifyMethod.KTP, idNumber: '3201010101011234' },
        {
          mimetype: 'image/png',
          size: MAX_KTP_FILE_SIZE_BYTES + 1,
          buffer: VALID_PNG_BUFFER,
        } as Express.Multer.File,
      ),
    ).rejects.toThrow(BadRequestException);
  });

  it('rejects REKENING verification when bankAccountName mismatches registered owner', async () => {
    prisma.seller.findUnique.mockResolvedValue({
      id: 1,
      status: SellerStatus.PENDING,
      user: { name: 'Budi Santoso' },
    });

    await expect(
      service.submitVerification(10, {
        verifyMethod: VerifyMethod.REKENING,
        bankName: 'BRI',
        bankAccountNumber: '9876543210',
        bankAccountName: 'Orang Lain',
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('blocks verification submission for BLOCKED sellers', async () => {
    prisma.seller.findUnique.mockResolvedValue({
      id: 1,
      status: SellerStatus.BLOCKED,
      user: { name: 'Budi' },
    });

    await expect(
      service.submitVerification(10, {
        verifyMethod: VerifyMethod.REKENING,
        bankName: 'BCA',
        bankAccountNumber: '12345678',
        bankAccountName: 'Budi',
      }),
    ).rejects.toThrow(ForbiddenException);
  });

  it('approves and rejects seller via admin verify', async () => {
    prisma.seller.findUnique.mockResolvedValue({
      id: 1,
      status: SellerStatus.PENDING,
    });
    prisma.seller.update.mockImplementation(async ({ data }) => ({
      id: 1,
      ...data,
    }));

    const approved = await service.verifySellerByAdmin(1, {
      decision: 'APPROVE',
    });
    expect(approved.status).toBe(SellerStatus.VERIFIED);
    expect(approved.verifiedBadge).toBe(true);

    await expect(
      service.verifySellerByAdmin(1, {
        decision: 'REJECT',
        rejectNote: 'pendek',
      }),
    ).rejects.toThrow(BadRequestException);

    const rejected = await service.verifySellerByAdmin(1, {
      decision: 'REJECT',
      rejectNote: 'Foto KTP buram dan tidak terbaca jelas.',
    });
    expect(rejected.status).toBe(SellerStatus.REJECTED);
    expect(rejected.verifiedBadge).toBe(false);
  });

  it('blocks seller and hides active/draft products atomically', async () => {
    prisma.seller.findUnique.mockResolvedValue({
      id: 1,
      rejectNote: null,
    });
    prisma.seller.update.mockResolvedValue({
      id: 1,
      status: SellerStatus.BLOCKED,
      verifiedBadge: false,
      rejectNote: 'Terindikasi penipuan',
    });
    prisma.product.updateMany.mockResolvedValue({ count: 3 });

    const res = await service.blockSellerByAdmin(1, {
      reason: 'Terindikasi penipuan',
    });

    expect(res.seller.status).toBe(SellerStatus.BLOCKED);
    expect(res.hiddenProductsCount).toBe(3);
    expect(prisma.product.updateMany).toHaveBeenCalledWith({
      where: {
        sellerId: 1,
        status: { in: [ProductStatus.ACTIVE, ProductStatus.DRAFT] },
      },
      data: { status: ProductStatus.HIDDEN },
    });
  });

  it('throws NotFoundException when blocking unknown seller', async () => {
    prisma.seller.findUnique.mockResolvedValue(null);
    await expect(service.blockSellerByAdmin(999, {})).rejects.toThrow(
      NotFoundException,
    );
  });
});
