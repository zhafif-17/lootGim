import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  LedgerType,
  Role,
  SellerStatus,
  WithdrawStatus,
} from '@prisma/client';
import { NotificationsService } from '../notifications/notifications.service';
import { PrismaService } from '../prisma/prisma.service';
import {
  CreateWithdrawalDto,
  ProcessWithdrawalDto,
} from './dto/withdrawals.dto';

@Injectable()
export class WithdrawalsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
    @Optional() private readonly notificationsService?: NotificationsService,
  ) {}

  getMinAmount(): number {
    const raw = Number(
      this.configService?.get<string>('WITHDRAW_MIN_AMOUNT') || 50000,
    );
    return Number.isFinite(raw) && raw > 0 ? raw : 50000;
  }

  private normalizeName(name: string): string {
    return name.trim().replace(/\s+/g, ' ').toLowerCase();
  }

  private mapWithdrawal(w: {
    id: number;
    actorType: Role;
    sellerId: number | null;
    affiliateId: number | null;
    amount: number;
    method: string;
    destinationName: string;
    accountNumber: string;
    accountName: string;
    status: WithdrawStatus;
    rejectNote: string | null;
    processedAt: Date | null;
    createdAt: Date;
  }) {
    return {
      id: w.id,
      actorType: w.actorType,
      sellerId: w.sellerId,
      affiliateId: w.affiliateId,
      amount: w.amount,
      method: w.method,
      destinationName: w.destinationName,
      accountNumber: w.accountNumber,
      accountName: w.accountName,
      status: w.status,
      rejectNote: w.rejectNote,
      processedAt: w.processedAt?.toISOString() ?? null,
      createdAt: w.createdAt.toISOString(),
    };
  }

  async getSellerWithdrawals(userId: number) {
    const seller = await this.prisma.seller.findUnique({
      where: { userId },
      include: {
        user: { select: { name: true, email: true } },
      },
    });
    if (!seller) {
      throw new NotFoundException('Profil penjual tidak ditemukan');
    }

    const rows = await this.prisma.withdrawal.findMany({
      where: { actorType: Role.SELLER, sellerId: seller.id },
      orderBy: { createdAt: 'desc' },
    });

    return {
      minAmount: this.getMinAmount(),
      seller: {
        id: seller.id,
        storeName: seller.storeName,
        ownerName: seller.user.name,
        status: seller.status,
        bankName: seller.bankName,
        bankAccountNumber: seller.bankAccountNumber,
        bankAccountName: seller.bankAccountName,
        balanceHeld: seller.balanceHeld,
        balanceAvailable: seller.balanceAvailable,
      },
      items: rows.map((w) => this.mapWithdrawal(w)),
    };
  }

  async requestSellerWithdrawal(userId: number, dto: CreateWithdrawalDto) {
    const minAmount = this.getMinAmount();
    if (dto.amount < minAmount) {
      throw new BadRequestException(
        `Minimal penarikan saldo adalah Rp ${minAmount.toLocaleString('id-ID')}`,
      );
    }

    const seller = await this.prisma.seller.findUnique({
      where: { userId },
      include: {
        user: { select: { name: true, email: true } },
      },
    });
    if (!seller) {
      throw new NotFoundException('Profil penjual tidak ditemukan');
    }
    if (seller.status !== SellerStatus.VERIFIED) {
      throw new ForbiddenException(
        'Hanya toko berstatus VERIFIED yang dapat mengajukan penarikan dana',
      );
    }

    const expectedOwner = seller.bankAccountName?.trim() || seller.user.name;
    if (
      this.normalizeName(dto.accountName) !== this.normalizeName(expectedOwner)
    ) {
      throw new BadRequestException(
        'Nama pemilik rekening tujuan wajib sama dengan nama pemilik pada verifikasi toko',
      );
    }

    if (seller.balanceAvailable < dto.amount) {
      throw new BadRequestException('Saldo yang dapat ditarik tidak mencukupi');
    }

    const destinationName = dto.destinationName.trim();
    const accountNumber = dto.accountNumber.trim();
    const accountName = dto.accountName.trim();

    const created = await this.prisma.$transaction(async (tx) => {
      const updated = await tx.seller.updateMany({
        where: {
          id: seller.id,
          balanceAvailable: { gte: dto.amount },
        },
        data: {
          balanceAvailable: { decrement: dto.amount },
        },
      });
      if (updated.count === 0) {
        throw new BadRequestException('Saldo yang dapat ditarik tidak mencukupi');
      }

      if (dto.method === 'BANK' && !seller.bankAccountNumber) {
        await tx.seller.update({
          where: { id: seller.id },
          data: {
            bankName: destinationName,
            bankAccountNumber: accountNumber,
            bankAccountName: accountName,
          },
        });
      }

      const withdrawal = await tx.withdrawal.create({
        data: {
          actorType: Role.SELLER,
          sellerId: seller.id,
          amount: dto.amount,
          method: dto.method,
          destinationName,
          accountNumber,
          accountName,
          status: WithdrawStatus.REQUESTED,
        },
      });

      await tx.ledgerEntry.create({
        data: {
          sellerId: seller.id,
          type: LedgerType.WITHDRAW_REQUEST,
          amount: dto.amount,
          note: `Pengajuan penarikan dana #${withdrawal.id} (${dto.method} ${destinationName})`,
        },
      });

      return withdrawal;
    });

    const refreshed = await this.prisma.seller.findUnique({
      where: { id: seller.id },
      select: { balanceAvailable: true },
    });

    return {
      withdrawal: this.mapWithdrawal(created),
      balanceAvailable: refreshed?.balanceAvailable ?? 0,
    };
  }

  async getAffiliateWithdrawals(userId: number) {
    const affiliate = await this.prisma.affiliate.findUnique({
      where: { userId },
      include: {
        user: { select: { name: true, email: true } },
      },
    });
    if (!affiliate) {
      throw new NotFoundException('Profil affiliator tidak ditemukan');
    }

    const rows = await this.prisma.withdrawal.findMany({
      where: { actorType: Role.AFFILIATE, affiliateId: affiliate.id },
      orderBy: { createdAt: 'desc' },
    });

    return {
      minAmount: this.getMinAmount(),
      affiliate: {
        id: affiliate.id,
        referralCode: affiliate.referralCode,
        ownerName: affiliate.user.name,
        balanceHeld: affiliate.balanceHeld,
        balanceAvailable: affiliate.balanceAvailable,
      },
      items: rows.map((w) => this.mapWithdrawal(w)),
    };
  }

  async requestAffiliateWithdrawal(userId: number, dto: CreateWithdrawalDto) {
    const minAmount = this.getMinAmount();
    if (dto.amount < minAmount) {
      throw new BadRequestException(
        `Minimal penarikan komisi adalah Rp ${minAmount.toLocaleString('id-ID')}`,
      );
    }

    const affiliate = await this.prisma.affiliate.findUnique({
      where: { userId },
      include: {
        user: { select: { name: true, email: true } },
      },
    });
    if (!affiliate) {
      throw new NotFoundException('Profil affiliator tidak ditemukan');
    }

    if (
      this.normalizeName(dto.accountName) !==
      this.normalizeName(affiliate.user.name)
    ) {
      throw new BadRequestException(
        'Nama pemilik rekening tujuan wajib sama dengan nama pada profil affiliator',
      );
    }

    if (affiliate.balanceAvailable < dto.amount) {
      throw new BadRequestException(
        'Saldo komisi yang dapat ditarik tidak mencukupi',
      );
    }

    const destinationName = dto.destinationName.trim();
    const accountNumber = dto.accountNumber.trim();
    const accountName = dto.accountName.trim();

    const created = await this.prisma.$transaction(async (tx) => {
      const updated = await tx.affiliate.updateMany({
        where: {
          id: affiliate.id,
          balanceAvailable: { gte: dto.amount },
        },
        data: {
          balanceAvailable: { decrement: dto.amount },
        },
      });
      if (updated.count === 0) {
        throw new BadRequestException(
          'Saldo komisi yang dapat ditarik tidak mencukupi',
        );
      }

      const withdrawal = await tx.withdrawal.create({
        data: {
          actorType: Role.AFFILIATE,
          affiliateId: affiliate.id,
          amount: dto.amount,
          method: dto.method,
          destinationName,
          accountNumber,
          accountName,
          status: WithdrawStatus.REQUESTED,
        },
      });

      await tx.ledgerEntry.create({
        data: {
          affiliateId: affiliate.id,
          type: LedgerType.WITHDRAW_REQUEST,
          amount: dto.amount,
          note: `Pengajuan penarikan komisi #${withdrawal.id} (${dto.method} ${destinationName})`,
        },
      });

      return withdrawal;
    });

    const refreshed = await this.prisma.affiliate.findUnique({
      where: { id: affiliate.id },
      select: { balanceAvailable: true },
    });

    return {
      withdrawal: this.mapWithdrawal(created),
      balanceAvailable: refreshed?.balanceAvailable ?? 0,
    };
  }

  async listAdminWithdrawals(statusFilter?: string) {
    const normalized = statusFilter?.trim().toUpperCase();
    let whereStatus: WithdrawStatus | undefined;
    if (normalized && normalized !== 'ALL') {
      if (
        !Object.values(WithdrawStatus).includes(normalized as WithdrawStatus)
      ) {
        throw new BadRequestException('Filter status penarikan tidak valid');
      }
      whereStatus = normalized as WithdrawStatus;
    }

    const rows = await this.prisma.withdrawal.findMany({
      where: whereStatus ? { status: whereStatus } : undefined,
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    });

    const sellerIds = [
      ...new Set(rows.map((r) => r.sellerId).filter((v): v is number => !!v)),
    ];
    const affiliateIds = [
      ...new Set(
        rows.map((r) => r.affiliateId).filter((v): v is number => !!v),
      ),
    ];

    const [sellers, affiliates] = await Promise.all([
      sellerIds.length
        ? this.prisma.seller.findMany({
            where: { id: { in: sellerIds } },
            select: {
              id: true,
              storeName: true,
              user: { select: { name: true, email: true } },
            },
          })
        : [],
      affiliateIds.length
        ? this.prisma.affiliate.findMany({
            where: { id: { in: affiliateIds } },
            select: {
              id: true,
              referralCode: true,
              user: { select: { name: true, email: true } },
            },
          })
        : [],
    ]);

    const sellerMap = new Map(sellers.map((s) => [s.id, s]));
    const affiliateMap = new Map(affiliates.map((a) => [a.id, a]));

    const pendingAgg = await this.prisma.withdrawal.aggregate({
      where: { status: WithdrawStatus.REQUESTED },
      _sum: { amount: true },
      _count: { id: true },
    });

    return {
      totalPendingAmount: pendingAgg._sum.amount ?? 0,
      totalPendingCount: pendingAgg._count.id,
      items: rows.map((w) => {
        const sellerInfo = w.sellerId ? sellerMap.get(w.sellerId) : undefined;
        const affInfo = w.affiliateId
          ? affiliateMap.get(w.affiliateId)
          : undefined;

        const actorName =
          w.actorType === Role.SELLER
            ? sellerInfo?.storeName ?? w.accountName
            : affInfo?.user.name ?? w.accountName;
        const actorEmail =
          w.actorType === Role.SELLER
            ? sellerInfo?.user.email ?? null
            : affInfo?.user.email ?? null;

        return {
          ...this.mapWithdrawal(w),
          actorName,
          actorEmail,
        };
      }),
    };
  }

  async processAdminWithdrawal(id: number, dto: ProcessWithdrawalDto) {
    const existing = await this.prisma.withdrawal.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('Permintaan penarikan tidak ditemukan');
    }
    if (existing.status !== WithdrawStatus.REQUESTED) {
      throw new BadRequestException(
        `Permintaan penarikan berstatus ${existing.status} sudah diproses`,
      );
    }

    const trimmedNote = dto.rejectNote?.trim() || null;
    if (dto.status === 'REJECTED' && (!trimmedNote || trimmedNote.length < 5)) {
      throw new BadRequestException(
        'Alasan penolakan wajib diisi minimal 5 karakter',
      );
    }

    const now = new Date();

    const updated = await this.prisma.$transaction(async (tx) => {
      const res = await tx.withdrawal.updateMany({
        where: { id, status: WithdrawStatus.REQUESTED },
        data: {
          status: dto.status,
          rejectNote: dto.status === 'REJECTED' ? trimmedNote : null,
          processedAt: now,
        },
      });
      if (res.count === 0) {
        throw new BadRequestException(
          'Permintaan penarikan sudah diproses oleh admin lain',
        );
      }

      if (dto.status === 'REJECTED') {
        if (existing.actorType === Role.SELLER && existing.sellerId) {
          await tx.seller.update({
            where: { id: existing.sellerId },
            data: { balanceAvailable: { increment: existing.amount } },
          });
          await tx.ledgerEntry.create({
            data: {
              sellerId: existing.sellerId,
              type: LedgerType.WITHDRAW_REJECTED,
              amount: existing.amount,
              note: `Penolakan penarikan #${existing.id}: ${trimmedNote}`,
            },
          });
        } else if (
          existing.actorType === Role.AFFILIATE &&
          existing.affiliateId
        ) {
          await tx.affiliate.update({
            where: { id: existing.affiliateId },
            data: { balanceAvailable: { increment: existing.amount } },
          });
          await tx.ledgerEntry.create({
            data: {
              affiliateId: existing.affiliateId,
              type: LedgerType.WITHDRAW_REJECTED,
              amount: existing.amount,
              note: `Penolakan penarikan komisi #${existing.id}: ${trimmedNote}`,
            },
          });
        }
      } else {
        if (existing.actorType === Role.SELLER && existing.sellerId) {
          await tx.ledgerEntry.create({
            data: {
              sellerId: existing.sellerId,
              type: LedgerType.WITHDRAW_PAID,
              amount: existing.amount,
              note: `Pencairan dana #${existing.id} ke ${existing.destinationName} (${existing.accountNumber})`,
            },
          });
        } else if (
          existing.actorType === Role.AFFILIATE &&
          existing.affiliateId
        ) {
          await tx.ledgerEntry.create({
            data: {
              affiliateId: existing.affiliateId,
              type: LedgerType.WITHDRAW_PAID,
              amount: existing.amount,
              note: `Pencairan komisi #${existing.id} ke ${existing.destinationName} (${existing.accountNumber})`,
            },
          });
        }
      }

      return tx.withdrawal.findUnique({ where: { id } });
    });

    let recipientEmail: string | null = null;
    if (existing.actorType === Role.SELLER && existing.sellerId) {
      const seller = await this.prisma.seller.findUnique({
        where: { id: existing.sellerId },
        select: { user: { select: { email: true } } },
      });
      recipientEmail = seller?.user.email ?? null;
    } else if (existing.actorType === Role.AFFILIATE && existing.affiliateId) {
      const aff = await this.prisma.affiliate.findUnique({
        where: { id: existing.affiliateId },
        select: { user: { select: { email: true } } },
      });
      recipientEmail = aff?.user.email ?? null;
    }

    if (recipientEmail && this.notificationsService) {
      await this.notificationsService.notifyWithdrawalProcessed({
        withdrawalId: existing.id,
        recipientEmail,
        recipientPhone:
          existing.method === 'EWALLET' ? existing.accountNumber : null,
        recipientRole:
          existing.actorType === Role.AFFILIATE ? 'AFFILIATE' : 'SELLER',
        amount: existing.amount,
        status: dto.status,
        note: trimmedNote,
      });
    }

    return this.mapWithdrawal(updated!);
  }
}
