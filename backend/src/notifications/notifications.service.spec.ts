import { ConfigService } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import { Job } from 'bullmq';
import * as nodemailer from 'nodemailer';
import { PrismaService } from '../prisma/prisma.service';
import {
  JOB_SEND_NOTIFICATION,
  NOTIFICATION_MAX_ATTEMPTS,
  NotificationJobData,
} from './notifications.constants';
import { NotificationsProcessor } from './notifications.processor';
import { NotificationsService } from './notifications.service';
import { WhatsAppAdapter } from './whatsapp.adapter';

jest.mock('nodemailer', () => ({
  createTransport: jest.fn(),
}));

describe('NotificationsService & WhatsAppAdapter & NotificationsProcessor', () => {
  let service: NotificationsService;
  let processor: NotificationsProcessor;
  let whatsappAdapter: WhatsAppAdapter;

  const mockPrisma = {
    notificationLog: {
      create: jest.fn(),
    },
  };

  const configMap: Record<string, string> = {
    FRONTEND_URL: 'http://localhost:3000',
    SMTP_HOST: 'smtp.real.local',
    SMTP_PORT: '587',
    SMTP_USER: 'notif@lootgim.id',
    SMTP_PASS: 'secret',
    SMTP_FROM: 'LootGim <notif@lootgim.id>',
    WA_API_URL: 'https://wa.provider.test/send',
    WA_API_TOKEN: 'wa-secret-token',
  };

  const mockConfig = {
    get: jest.fn((key: string) => configMap[key]),
  };

  const mockQueue = {
    add: jest.fn(),
  };

  const mockSendMail = jest.fn();

  beforeEach(async () => {
    jest.clearAllMocks();
    mockConfig.get.mockImplementation((key: string) => configMap[key]);
    (nodemailer.createTransport as jest.Mock).mockReturnValue({
      sendMail: mockSendMail,
    });
    mockSendMail.mockResolvedValue({ messageId: 'msg-1' });

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        WhatsAppAdapter,
        NotificationsService,
        NotificationsProcessor,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: ConfigService, useValue: mockConfig },
        { provide: 'BullQueue_notifications', useValue: mockQueue },
      ],
    }).compile();

    service = module.get<NotificationsService>(NotificationsService);
    processor = module.get<NotificationsProcessor>(NotificationsProcessor);
    whatsappAdapter = module.get<WhatsAppAdapter>(WhatsAppAdapter);
  });

  it('queues notifications with 3 retry attempts', async () => {
    await service.notifyPaymentSuccess({
      invoiceNo: 'LG-261208-ABC123',
      total: 50000,
      buyerName: 'Budi',
      buyerEmail: 'budi@example.com',
      buyerPhone: '081234567890',
    });

    expect(mockQueue.add).toHaveBeenCalledTimes(2);
    expect(mockQueue.add).toHaveBeenNthCalledWith(
      1,
      JOB_SEND_NOTIFICATION,
      expect.objectContaining({
        channel: 'EMAIL',
        recipient: 'budi@example.com',
        template: 'payment_success',
      }),
      expect.objectContaining({ attempts: NOTIFICATION_MAX_ATTEMPTS }),
    );
    expect(mockQueue.add).toHaveBeenNthCalledWith(
      2,
      JOB_SEND_NOTIFICATION,
      expect.objectContaining({
        channel: 'WHATSAPP',
        recipient: '6281234567890',
        template: 'payment_success',
      }),
      expect.objectContaining({ attempts: NOTIFICATION_MAX_ATTEMPTS }),
    );
  });

  it('skips WhatsApp when buyer phone number is empty', async () => {
    await service.notifyOrderDelivered({
      invoiceNo: 'LG-261208-XYZ999',
      buyerName: 'Siti',
      buyerEmail: 'siti@example.com',
      buyerPhone: '',
    });

    expect(mockQueue.add).toHaveBeenCalledTimes(1);
    const jobPayload = mockQueue.add.mock.calls[0][1] as NotificationJobData;
    expect(jobPayload.channel).toBe('EMAIL');
    expect(jobPayload.template).toBe('order_delivered');
    expect(jobPayload.body).toContain('/cek-invoice?invoice=LG-261208-XYZ999');
    expect(jobPayload.body).not.toMatch(/CODE-|SECRET-KEY/i);
  });

  it('notifies both buyer and seller when claim is opened or responded', async () => {
    await service.notifyClaimOpened({
      claimId: 12,
      invoiceNo: 'LG-261208-CLM001',
      productName: 'Canva Pro 1 Bulan',
      buyerName: 'Andi',
      buyerEmail: 'andi@example.com',
      buyerPhone: '085611112222',
      sellerEmail: 'toko@example.com',
    });

    expect(mockQueue.add).toHaveBeenCalledTimes(3);
    const recipients = mockQueue.add.mock.calls.map(
      (call) => `${call[1].channel}:${call[1].recipient}:${call[1].template}`,
    );
    expect(recipients).toEqual([
      'EMAIL:andi@example.com:claim_opened',
      'WHATSAPP:6285611112222:claim_opened',
      'EMAIL:toko@example.com:claim_opened',
    ]);

    mockQueue.add.mockClear();

    await service.notifyClaimResponded({
      claimId: 12,
      invoiceNo: 'LG-261208-CLM001',
      productName: 'Canva Pro 1 Bulan',
      buyerName: 'Andi',
      buyerEmail: 'andi@example.com',
      buyerPhone: null,
      sellerEmail: 'toko@example.com',
      summary: 'Penjual memberikan kode pengganti',
    });

    expect(mockQueue.add).toHaveBeenCalledTimes(2);
    expect(mockQueue.add.mock.calls[0][1].template).toBe('claim_responded');
    expect(mockQueue.add.mock.calls[1][1].recipient).toBe('toko@example.com');
  });

  it('queues withdrawal processed notifications for seller or affiliate', async () => {
    await service.notifyWithdrawalProcessed({
      withdrawalId: 44,
      recipientEmail: 'aff@example.com',
      recipientPhone: '081900001111',
      recipientRole: 'AFFILIATE',
      amount: 120000,
      status: 'PAID',
    });

    expect(mockQueue.add).toHaveBeenCalledTimes(2);
    expect(mockQueue.add.mock.calls[0][1].template).toBe('withdrawal_processed');
    expect(mockQueue.add.mock.calls[0][1].body).toContain('/affiliate');
  });

  it('sends email via nodemailer and logs SENT in notification_logs', async () => {
    const fakeJob = {
      name: JOB_SEND_NOTIFICATION,
      attemptsMade: 0,
      opts: { attempts: 3 },
      data: {
        channel: 'EMAIL',
        recipient: 'buyer@example.com',
        template: 'payment_success',
        subject: 'Pembayaran Berhasil',
        body: 'Terima kasih.',
      },
    } as unknown as Job<NotificationJobData>;

    const result = await processor.process(fakeJob);

    expect(result).toEqual({ status: 'SENT' });
    expect(mockSendMail).toHaveBeenCalledWith({
      from: 'LootGim <notif@lootgim.id>',
      to: 'buyer@example.com',
      subject: 'Pembayaran Berhasil',
      text: 'Terima kasih.',
    });
    expect(mockPrisma.notificationLog.create).toHaveBeenCalledWith({
      data: {
        channel: 'EMAIL',
        recipient: 'buyer@example.com',
        template: 'payment_success',
        status: 'SENT',
      },
    });
  });

  it('calls WA_API_URL with WA_API_TOKEN and records SENT', async () => {
    const fetchSpy = jest
      .spyOn(global, 'fetch')
      .mockResolvedValue({ ok: true, status: 200 } as Response);

    const fakeJob = {
      name: JOB_SEND_NOTIFICATION,
      attemptsMade: 0,
      opts: { attempts: 3 },
      data: {
        channel: 'WHATSAPP',
        recipient: '6281234567890',
        template: 'order_delivered',
        body: 'Pesanan siap diakses.',
      },
    } as unknown as Job<NotificationJobData>;

    const result = await processor.process(fakeJob);

    expect(result).toEqual({ status: 'SENT' });
    expect(fetchSpy).toHaveBeenCalledWith(
      'https://wa.provider.test/send',
      expect.objectContaining({
        method: 'POST',
        headers: expect.objectContaining({
          Authorization: 'Bearer wa-secret-token',
        }),
      }),
    );
    expect(mockPrisma.notificationLog.create).toHaveBeenCalledWith({
      data: {
        channel: 'WHATSAPP',
        recipient: '6281234567890',
        template: 'order_delivered',
        status: 'SENT',
      },
    });

    fetchSpy.mockRestore();
  });

  it('retries on transient failure and logs FAILED only on final attempt 3/3', async () => {
    mockSendMail.mockRejectedValue(new Error('SMTP connection timeout'));

    const attempt1Job = {
      name: JOB_SEND_NOTIFICATION,
      attemptsMade: 0,
      opts: { attempts: 3 },
      data: {
        channel: 'EMAIL',
        recipient: 'fail@example.com',
        template: 'payment_success',
        subject: 'Subj',
        body: 'Body',
      },
    } as unknown as Job<NotificationJobData>;

    await expect(processor.process(attempt1Job)).rejects.toThrow(
      'SMTP connection timeout',
    );
    expect(mockPrisma.notificationLog.create).not.toHaveBeenCalled();

    const attempt3Job = {
      ...attempt1Job,
      attemptsMade: 2,
    } as unknown as Job<NotificationJobData>;

    await expect(processor.process(attempt3Job)).rejects.toThrow(
      'SMTP connection timeout',
    );
    expect(mockPrisma.notificationLog.create).toHaveBeenCalledWith({
      data: {
        channel: 'EMAIL',
        recipient: 'fail@example.com',
        template: 'payment_success',
        status: 'FAILED',
      },
    });
  });

  it('normalizes phone numbers cleanly in WhatsAppAdapter', () => {
    expect(whatsappAdapter.normalizePhone('0812-3456-7890')).toBe(
      '6281234567890',
    );
    expect(whatsappAdapter.normalizePhone('+62 811 222 333')).toBe(
      '62811222333',
    );
    expect(whatsappAdapter.normalizePhone('123')).toBeNull();
  });
});
