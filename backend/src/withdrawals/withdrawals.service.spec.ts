import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import {
  LedgerType,
  Role,
  SellerStatus,
  WithdrawStatus,
} from '@prisma/client';
import { NotificationsService } from '../notifications/notifications.service';
import { PrismaService } from '../prisma/prisma.service';
import { WithdrawalsService } from './withdrawals.service';

describe('WithdrawalsService', () => {
  let service: WithdrawalsService;

  const mockTx = {
    seller: {
      updateMany: jest.fn(),
      update: jest.fn(),
    },
    affiliate: {
      updateMany: jest.fn(),
      update: jest.fn(),
    },
    withdrawal: {
      create: jest.fn(),
      updateMany: jest.fn(),
      findUnique: jest.fn(),
    },
    ledgerEntry: {
      create: jest.fn(),
    },
  };

  const mockPrisma = {
    seller: {
      findUnique: jest.fn(),
      findMany: jest.fn(),
    },
    affiliate: {
      findUnique: jest.fn(),
      findMany: jest.fn(),
    },
    withdrawal: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
      aggregate: jest.fn(),
    },
    $transaction: jest.fn((cb: (tx: typeof mockTx) => unknown) => cb(mockTx)),
  };

  const mockConfig = {
    get: jest.fn((key: string) =>
      key === 'WITHDRAW_MIN_AMOUNT' ? '50000' : undefined,
    ),
  };

  const mockNotifications = {
    notifyWithdrawalProcessed: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        WithdrawalsService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: ConfigService, useValue: mockConfig },
        { provide: NotificationsService, useValue: mockNotifications },
      ],
    }).compile();

    service = module.get<WithdrawalsService>(WithdrawalsService);
    jest.clearAllMocks();
  });

  describe('requestSellerWithdrawal', () => {
    const baseDto = {
      amount: 100000,
      method: 'BANK' as const,
      destinationName: 'BCA',
      accountNumber: '1234567890',
      accountName: 'Budi Santoso',
    };

    it('rejects amount below WITHDRAW_MIN_AMOUNT', async () => {
      await expect(
        service.requestSellerWithdrawal(1, { ...baseDto, amount: 49999 }),
      ).rejects.toThrow(BadRequestException);
    });

    it('rejects non-VERIFIED seller', async () => {
      mockPrisma.seller.findUnique.mockResolvedValue({
        id: 10,
        status: SellerStatus.PENDING,
        balanceAvailable: 200000,
        user: { name: 'Budi Santoso', email: 'budi@test.local' },
      });

      await expect(
        service.requestSellerWithdrawal(1, baseDto),
      ).rejects.toThrow(ForbiddenException);
    });

    it('rejects mismatched account holder name', async () => {
      mockPrisma.seller.findUnique.mockResolvedValue({
        id: 10,
        status: SellerStatus.VERIFIED,
        bankAccountName: 'Budi Santoso',
        balanceAvailable: 200000,
        user: { name: 'Budi Santoso', email: 'budi@test.local' },
      });

      await expect(
        service.requestSellerWithdrawal(1, {
          ...baseDto,
          accountName: 'Orang Lain',
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('creates withdrawal and WITHDRAW_REQUEST ledger entry atomically', async () => {
      mockPrisma.seller.findUnique
        .mockResolvedValueOnce({
          id: 10,
          status: SellerStatus.VERIFIED,
          bankName: 'BCA',
          bankAccountNumber: '1234567890',
          bankAccountName: 'Budi Santoso',
          balanceAvailable: 250000,
          user: { name: 'Budi Santoso', email: 'budi@test.local' },
        })
        .mockResolvedValueOnce({ balanceAvailable: 150000 });

      mockTx.seller.updateMany.mockResolvedValue({ count: 1 });
      mockTx.withdrawal.create.mockResolvedValue({
        id: 5,
        actorType: Role.SELLER,
        sellerId: 10,
        affiliateId: null,
        amount: 100000,
        method: 'BANK',
        destinationName: 'BCA',
        accountNumber: '1234567890',
        accountName: 'Budi Santoso',
        status: WithdrawStatus.REQUESTED,
        rejectNote: null,
        processedAt: null,
        createdAt: new Date('2026-12-08T12:00:00.000Z'),
      });

      const res = await service.requestSellerWithdrawal(1, baseDto);

      expect(res.withdrawal.id).toBe(5);
      expect(res.withdrawal.status).toBe(WithdrawStatus.REQUESTED);
      expect(res.balanceAvailable).toBe(150000);
      expect(mockTx.ledgerEntry.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          sellerId: 10,
          type: LedgerType.WITHDRAW_REQUEST,
          amount: 100000,
        }),
      });
    });
  });

  describe('requestAffiliateWithdrawal', () => {
    it('creates affiliate withdrawal and rejects mismatched name', async () => {
      mockPrisma.affiliate.findUnique
        .mockResolvedValueOnce({
          id: 20,
          balanceAvailable: 120000,
          user: { name: 'Rina Aff', email: 'rina@test.local' },
        })
        .mockResolvedValueOnce({
          id: 20,
          balanceAvailable: 120000,
          user: { name: 'Rina Aff', email: 'rina@test.local' },
        })
        .mockResolvedValueOnce({ balanceAvailable: 20000 });

      await expect(
        service.requestAffiliateWithdrawal(2, {
          amount: 100000,
          method: 'EWALLET',
          destinationName: 'GoPay',
          accountNumber: '08123456789',
          accountName: 'Nama Beda',
        }),
      ).rejects.toThrow(BadRequestException);

      mockTx.affiliate.updateMany.mockResolvedValue({ count: 1 });
      mockTx.withdrawal.create.mockResolvedValue({
        id: 6,
        actorType: Role.AFFILIATE,
        sellerId: null,
        affiliateId: 20,
        amount: 100000,
        method: 'EWALLET',
        destinationName: 'GoPay',
        accountNumber: '08123456789',
        accountName: 'Rina Aff',
        status: WithdrawStatus.REQUESTED,
        rejectNote: null,
        processedAt: null,
        createdAt: new Date('2026-12-08T12:00:00.000Z'),
      });

      const res = await service.requestAffiliateWithdrawal(2, {
        amount: 100000,
        method: 'EWALLET',
        destinationName: 'GoPay',
        accountNumber: '08123456789',
        accountName: 'rina aff',
      });

      expect(res.withdrawal.id).toBe(6);
      expect(res.balanceAvailable).toBe(20000);
      expect(mockTx.ledgerEntry.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          affiliateId: 20,
          type: LedgerType.WITHDRAW_REQUEST,
          amount: 100000,
        }),
      });
    });
  });

  describe('processAdminWithdrawal', () => {
    it('throws NotFoundException when withdrawal missing', async () => {
      mockPrisma.withdrawal.findUnique.mockResolvedValue(null);
      await expect(
        service.processAdminWithdrawal(99, { status: 'PAID' }),
      ).rejects.toThrow(NotFoundException);
    });

    it('marks PAID, creates WITHDRAW_PAID ledger entry, and notifies seller', async () => {
      const baseRow = {
        id: 5,
        actorType: Role.SELLER,
        sellerId: 10,
        affiliateId: null,
        amount: 100000,
        method: 'BANK',
        destinationName: 'BCA',
        accountNumber: '1234567890',
        accountName: 'Budi Santoso',
        status: WithdrawStatus.REQUESTED,
        rejectNote: null,
        processedAt: null,
        createdAt: new Date('2026-12-08T12:00:00.000Z'),
      };
      mockPrisma.withdrawal.findUnique.mockResolvedValue(baseRow);
      mockTx.withdrawal.updateMany.mockResolvedValue({ count: 1 });
      mockTx.withdrawal.findUnique.mockResolvedValue({
        ...baseRow,
        status: WithdrawStatus.PAID,
        processedAt: new Date('2026-12-08T13:00:00.000Z'),
      });
      mockPrisma.seller.findUnique.mockResolvedValue({
        user: { email: 'budi@test.local' },
      });

      const res = await service.processAdminWithdrawal(5, { status: 'PAID' });

      expect(res.status).toBe(WithdrawStatus.PAID);
      expect(mockTx.ledgerEntry.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          sellerId: 10,
          type: LedgerType.WITHDRAW_PAID,
          amount: 100000,
        }),
      });
      expect(mockNotifications.notifyWithdrawalProcessed).toHaveBeenCalledWith(
        expect.objectContaining({
          withdrawalId: 5,
          recipientEmail: 'budi@test.local',
          recipientRole: 'SELLER',
          status: 'PAID',
        }),
      );
    });

    it('rejects REJECTED without note, refunds balance + WITHDRAW_REJECTED on valid rejection', async () => {
      const baseRow = {
        id: 6,
        actorType: Role.AFFILIATE,
        sellerId: null,
        affiliateId: 20,
        amount: 100000,
        method: 'EWALLET',
        destinationName: 'GoPay',
        accountNumber: '08123456789',
        accountName: 'Rina Aff',
        status: WithdrawStatus.REQUESTED,
        rejectNote: null,
        processedAt: null,
        createdAt: new Date('2026-12-08T12:00:00.000Z'),
      };
      mockPrisma.withdrawal.findUnique.mockResolvedValue(baseRow);

      await expect(
        service.processAdminWithdrawal(6, { status: 'REJECTED', rejectNote: 'no' }),
      ).rejects.toThrow(BadRequestException);

      mockTx.withdrawal.updateMany.mockResolvedValue({ count: 1 });
      mockTx.withdrawal.findUnique.mockResolvedValue({
        ...baseRow,
        status: WithdrawStatus.REJECTED,
        rejectNote: 'Nomor akun tidak ditemukan',
        processedAt: new Date('2026-12-08T13:00:00.000Z'),
      });
      mockPrisma.affiliate.findUnique.mockResolvedValue({
        user: { email: 'rina@test.local' },
      });

      const res = await service.processAdminWithdrawal(6, {
        status: 'REJECTED',
        rejectNote: 'Nomor akun tidak ditemukan',
      });

      expect(res.status).toBe(WithdrawStatus.REJECTED);
      expect(mockTx.affiliate.update).toHaveBeenCalledWith({
        where: { id: 20 },
        data: { balanceAvailable: { increment: 100000 } },
      });
      expect(mockTx.ledgerEntry.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          affiliateId: 20,
          type: LedgerType.WITHDRAW_REJECTED,
          amount: 100000,
        }),
      });
      expect(mockNotifications.notifyWithdrawalProcessed).toHaveBeenCalledWith(
        expect.objectContaining({
          withdrawalId: 6,
          recipientEmail: 'rina@test.local',
          recipientRole: 'AFFILIATE',
          status: 'REJECTED',
        }),
      );
    });
  });
});
