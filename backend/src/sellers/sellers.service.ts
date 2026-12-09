import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { Prisma, ProductStatus, SellerStatus, VerifyMethod } from '@prisma/client';
import { randomUUID } from 'crypto';
import * as fs from 'fs/promises';
import * as path from 'path';
import { PrismaService } from '../prisma/prisma.service';
import { CATALOG_CACHE_PREFIX } from '../products/products.service';
import { RedisService } from '../redis/redis.service';
import { BlockSellerDto } from './dto/block-seller.dto';
import { ListSellersQueryDto } from './dto/list-sellers-query.dto';
import { SubmitVerificationDto } from './dto/submit-verification.dto';
import { VerifySellerDto } from './dto/verify-seller.dto';

export const MAX_KTP_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
export const MAX_AVATAR_FILE_SIZE_BYTES = 2 * 1024 * 1024; // 2 MB
const ALLOWED_KTP_MIME_TYPES = new Set(['image/jpeg', 'image/png']);
const ALLOWED_AVATAR_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
]);
const KTP_UPLOAD_DIR = path.resolve(process.cwd(), 'uploads', 'ktp');
const AVATAR_UPLOAD_DIR = path.resolve(process.cwd(), 'uploads', 'sellers');

@Injectable()
export class SellersService {
  constructor(
    private readonly prisma: PrismaService,
    @Optional() private readonly redis?: RedisService,
  ) {}

  async submitVerification(
    userId: number,
    dto: SubmitVerificationDto,
    file?: Express.Multer.File,
  ) {
    const seller = await this.prisma.seller.findUnique({
      where: { userId },
      include: {
        user: { select: { name: true } },
      },
    });

    if (!seller) {
      throw new NotFoundException('Profil penjual tidak ditemukan');
    }

    if (seller.status === SellerStatus.BLOCKED) {
      throw new ForbiddenException(
        'Akun toko diblokir dan tidak dapat mengajukan verifikasi',
      );
    }

    if (seller.status === SellerStatus.VERIFIED) {
      throw new BadRequestException('Toko sudah terverifikasi');
    }

    const hasAnyBankField = Boolean(
      dto.bankName || dto.bankAccountNumber || dto.bankAccountName,
    );
    const hasAllBankFields = Boolean(
      dto.bankName?.trim() &&
        dto.bankAccountNumber?.trim() &&
        dto.bankAccountName?.trim(),
    );

    if (dto.verifyMethod === VerifyMethod.REKENING && !hasAllBankFields) {
      throw new BadRequestException(
        'Nama bank, nomor rekening, dan nama pemilik rekening wajib diisi',
      );
    }

    if (hasAnyBankField && !hasAllBankFields) {
      throw new BadRequestException(
        'Data rekening (nama bank, nomor rekening, dan nama pemilik) harus diisi lengkap',
      );
    }

    if (
      dto.bankAccountName &&
      dto.bankAccountName.trim().toLowerCase() !==
        seller.user.name.trim().toLowerCase()
    ) {
      throw new BadRequestException(
        'Nama pemilik rekening wajib sama dengan nama pemilik toko yang didaftarkan',
      );
    }

    let idNumberMasked = seller.idNumberMasked;
    let idImageUrl = seller.idImageUrl;

    if (dto.verifyMethod === VerifyMethod.KTP) {
      if (!dto.idNumber) {
        throw new BadRequestException('Nomor KTP 16 digit wajib diisi');
      }
      if (!file) {
        throw new BadRequestException(
          'Foto KTP wajib diunggah untuk verifikasi KTP',
        );
      }

      const ext = this.validateKtpImage(file);
      idImageUrl = await this.saveKtpImage(file.buffer, ext);
      idNumberMasked = this.maskIdNumber(dto.idNumber);
    } else if (file) {
      const ext = this.validateKtpImage(file);
      idImageUrl = await this.saveKtpImage(file.buffer, ext);
      if (dto.idNumber) {
        idNumberMasked = this.maskIdNumber(dto.idNumber);
      }
    }

    return this.prisma.seller.update({
      where: { id: seller.id },
      data: {
        verifyMethod: dto.verifyMethod,
        status: SellerStatus.PENDING,
        verifiedBadge: false,
        rejectNote: null,
        idNumberMasked,
        idImageUrl,
        ...(hasAllBankFields
          ? {
              bankName: dto.bankName!.trim(),
              bankAccountNumber: dto.bankAccountNumber!.trim(),
              bankAccountName: dto.bankAccountName!.trim(),
            }
          : {}),
      },
      select: {
        id: true,
        storeName: true,
        slug: true,
        avatarUrl: true,
        status: true,
        verifiedBadge: true,
        verifyMethod: true,
        idNumberMasked: true,
        idImageUrl: true,
        bankName: true,
        bankAccountNumber: true,
        bankAccountName: true,
        rejectNote: true,
      },
    });
  }

  async getMyProfile(userId: number) {
    const seller = await this.prisma.seller.findUnique({
      where: { userId },
      select: {
        id: true,
        storeName: true,
        slug: true,
        avatarUrl: true,
        status: true,
        verifiedBadge: true,
        verifyMethod: true,
        idNumberMasked: true,
        idImageUrl: true,
        bankName: true,
        bankAccountNumber: true,
        bankAccountName: true,
        balanceHeld: true,
        balanceAvailable: true,
        rejectNote: true,
        createdAt: true,
        user: { select: { id: true, name: true, email: true } },
      },
    });

    if (!seller) {
      throw new NotFoundException('Profil penjual tidak ditemukan');
    }

    return seller;
  }

  async listSellersForAdmin(query: ListSellersQueryDto) {
    const term = query.search?.trim();
    const take = query.take ?? 50;
    const page = query.page ?? 1;

    const where: Prisma.SellerWhereInput = {
      ...(query.status ? { status: query.status } : {}),
      ...(term
        ? {
            OR: [
              { storeName: { contains: term } },
              { slug: { contains: term } },
              { user: { is: { name: { contains: term } } } },
              { user: { is: { email: { contains: term } } } },
            ],
          }
        : {}),
    };

    const [items, total] = await this.prisma.$transaction([
      this.prisma.seller.findMany({
        where,
        orderBy: [{ status: 'asc' }, { createdAt: 'desc' }],
        skip: (page - 1) * take,
        take,
        select: {
          id: true,
          storeName: true,
          slug: true,
          status: true,
          verifiedBadge: true,
          verifyMethod: true,
          idNumberMasked: true,
          idImageUrl: true,
          bankName: true,
          bankAccountNumber: true,
          bankAccountName: true,
          rejectNote: true,
          createdAt: true,
          user: { select: { id: true, name: true, email: true } },
          _count: { select: { products: true } },
        },
      }),
      this.prisma.seller.count({ where }),
    ]);

    return { items, total, page, take };
  }

  async verifySellerByAdmin(sellerId: number, dto: VerifySellerDto) {
    const seller = await this.prisma.seller.findUnique({
      where: { id: sellerId },
      select: { id: true, status: true },
    });

    if (!seller) {
      throw new NotFoundException('Penjual tidak ditemukan');
    }

    if (seller.status === SellerStatus.BLOCKED) {
      throw new BadRequestException(
        'Penjual sedang diblokir dan tidak dapat diverifikasi',
      );
    }

    if (dto.decision === 'APPROVE') {
      const approved = await this.prisma.seller.update({
        where: { id: sellerId },
        data: {
          status: SellerStatus.VERIFIED,
          verifiedBadge: true,
          rejectNote: null,
        },
        select: {
          id: true,
          storeName: true,
          slug: true,
          status: true,
          verifiedBadge: true,
          rejectNote: true,
        },
      });
      await this.redis?.delByPattern(`${CATALOG_CACHE_PREFIX}*`);
      return approved;
    }

    const note = dto.rejectNote?.trim();
    if (!note || note.length < 10) {
      throw new BadRequestException('Catatan penolakan minimal 10 karakter');
    }

    return this.prisma.seller.update({
      where: { id: sellerId },
      data: {
        status: SellerStatus.REJECTED,
        verifiedBadge: false,
        rejectNote: note,
      },
      select: {
        id: true,
        storeName: true,
        slug: true,
        avatarUrl: true,
        status: true,
        verifiedBadge: true,
        rejectNote: true,
      },
    });
  }

  async blockSellerByAdmin(sellerId: number, dto: BlockSellerDto) {
    const seller = await this.prisma.seller.findUnique({
      where: { id: sellerId },
      select: { id: true, rejectNote: true },
    });

    if (!seller) {
      throw new NotFoundException('Penjual tidak ditemukan');
    }

    const result = await this.prisma.$transaction(async (tx) => {
      const updatedSeller = await tx.seller.update({
        where: { id: sellerId },
        data: {
          status: SellerStatus.BLOCKED,
          verifiedBadge: false,
          rejectNote: dto.reason?.trim() || seller.rejectNote,
        },
        select: {
          id: true,
          storeName: true,
          slug: true,
          status: true,
          verifiedBadge: true,
          rejectNote: true,
        },
      });

      const hiddenProducts = await tx.product.updateMany({
        where: {
          sellerId,
          status: { in: [ProductStatus.ACTIVE, ProductStatus.DRAFT] },
        },
        data: { status: ProductStatus.HIDDEN },
      });

      return {
        seller: updatedSeller,
        hiddenProductsCount: hiddenProducts.count,
      };
    });
    await this.redis?.delByPattern(`${CATALOG_CACHE_PREFIX}*`);
    return result;
  }

  async getKtpImageFile(sellerId: number): Promise<string> {
    const seller = await this.prisma.seller.findUnique({
      where: { id: sellerId },
      select: { idImageUrl: true },
    });

    if (!seller?.idImageUrl) {
      throw new NotFoundException('Dokumen KTP tidak ditemukan');
    }

    const filename = path.basename(seller.idImageUrl);
    const resolved = path.resolve(KTP_UPLOAD_DIR, filename);

    if (!resolved.startsWith(KTP_UPLOAD_DIR)) {
      throw new NotFoundException('Dokumen KTP tidak ditemukan');
    }

    try {
      await fs.access(resolved);
    } catch {
      throw new NotFoundException('File dokumen KTP tidak ditemukan di server');
    }

    return resolved;
  }

  private validateKtpImage(file: Express.Multer.File): 'jpg' | 'png' {
    if (!ALLOWED_KTP_MIME_TYPES.has(file.mimetype)) {
      throw new BadRequestException('Format foto KTP harus JPG atau PNG');
    }

    if (file.size > MAX_KTP_FILE_SIZE_BYTES) {
      throw new BadRequestException('Ukuran foto KTP maksimal 5 MB');
    }

    const ext = this.detectImageExtension(file.buffer);
    if (!ext) {
      throw new BadRequestException(
        'Isi file bukan gambar JPG atau PNG yang valid',
      );
    }

    return ext;
  }

  private detectImageExtension(buffer: Buffer): 'jpg' | 'png' | null {
    if (
      buffer.length >= 3 &&
      buffer[0] === 0xff &&
      buffer[1] === 0xd8 &&
      buffer[2] === 0xff
    ) {
      return 'jpg';
    }

    if (
      buffer.length >= 8 &&
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47 &&
      buffer[4] === 0x0d &&
      buffer[5] === 0x0a &&
      buffer[6] === 0x1a &&
      buffer[7] === 0x0a
    ) {
      return 'png';
    }

    return null;
  }

  private async saveKtpImage(
    buffer: Buffer,
    ext: 'jpg' | 'png',
  ): Promise<string> {
    await fs.mkdir(KTP_UPLOAD_DIR, { recursive: true });
    const filename = `${randomUUID()}.${ext}`;
    const targetPath = path.join(KTP_UPLOAD_DIR, filename);
    await fs.writeFile(targetPath, buffer);
    return `/uploads/ktp/${filename}`;
  }

  private maskIdNumber(idNumber: string): string {
    return `${'*'.repeat(12)}${idNumber.slice(-4)}`;
  }

  private detectAvatarExtension(buffer: Buffer): 'jpg' | 'png' | 'webp' | null {
    const base = this.detectImageExtension(buffer);
    if (base) return base;
    if (
      buffer.length >= 12 &&
      buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buffer.subarray(8, 12).toString('ascii') === 'WEBP'
    ) {
      return 'webp';
    }
    return null;
  }

  async uploadAvatar(userId: number, file?: Express.Multer.File) {
    if (!file) {
      throw new BadRequestException('File foto profil toko wajib dipilih');
    }
    if (!ALLOWED_AVATAR_MIME_TYPES.has(file.mimetype)) {
      throw new BadRequestException(
        'Format foto profil harus JPG, PNG, atau WEBP',
      );
    }
    if (file.size > MAX_AVATAR_FILE_SIZE_BYTES) {
      throw new BadRequestException('Ukuran foto profil maksimal 2 MB');
    }
    const ext = this.detectAvatarExtension(file.buffer);
    if (!ext) {
      throw new BadRequestException(
        'Isi file bukan gambar JPG, PNG, atau WEBP yang valid',
      );
    }

    const seller = await this.prisma.seller.findUnique({
      where: { userId },
      select: { id: true, avatarUrl: true },
    });
    if (!seller) {
      throw new NotFoundException('Profil penjual tidak ditemukan');
    }

    await fs.mkdir(AVATAR_UPLOAD_DIR, { recursive: true });
    const filename = `${randomUUID()}.${ext}`;
    await fs.writeFile(path.join(AVATAR_UPLOAD_DIR, filename), file.buffer);

    const newAvatarUrl = `/api/sellers/avatars/${filename}`;
    const updated = await this.prisma.seller.update({
      where: { id: seller.id },
      data: { avatarUrl: newAvatarUrl },
      select: { id: true, avatarUrl: true },
    });

    if (seller.avatarUrl?.startsWith('/api/sellers/avatars/')) {
      const oldName = path.basename(seller.avatarUrl);
      const oldPath = path.resolve(AVATAR_UPLOAD_DIR, oldName);
      if (oldPath.startsWith(AVATAR_UPLOAD_DIR)) {
        await fs.unlink(oldPath).catch(() => undefined);
      }
    }

    return updated;
  }

  async getAvatarImageFile(filename: string): Promise<string> {
    const clean = path.basename(filename);
    if (!clean || clean !== filename) {
      throw new NotFoundException('Foto profil toko tidak ditemukan');
    }

    const resolved = path.resolve(AVATAR_UPLOAD_DIR, clean);
    if (!resolved.startsWith(AVATAR_UPLOAD_DIR)) {
      throw new NotFoundException('Foto profil toko tidak ditemukan');
    }

    try {
      await fs.access(resolved);
    } catch {
      throw new NotFoundException('Foto profil toko tidak ditemukan');
    }

    return resolved;
  }
}
