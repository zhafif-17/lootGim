import { InjectQueue } from '@nestjs/bullmq';
import { Injectable, Logger, Optional } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Queue } from 'bullmq';
import * as nodemailer from 'nodemailer';
import { PrismaService } from '../prisma/prisma.service';
import {
  JOB_SEND_NOTIFICATION,
  NOTIFICATION_MAX_ATTEMPTS,
  NOTIFICATIONS_QUEUE,
  NotificationChannel,
  NotificationJobData,
  NotificationTemplate,
} from './notifications.constants';
import { WhatsAppAdapter } from './whatsapp.adapter';

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
    private readonly whatsappAdapter: WhatsAppAdapter,
    @Optional()
    @InjectQueue(NOTIFICATIONS_QUEUE)
    private readonly notificationsQueue?: Queue<NotificationJobData>,
  ) {}

  private getFrontendUrl(): string {
    return (
      this.configService.get<string>('FRONTEND_URL') ||
      this.configService.get<string>('APP_URL') ||
      'http://localhost:3000'
    ).replace(/\/$/, '');
  }

  private async recordLog(
    channel: NotificationChannel,
    recipient: string,
    template: NotificationTemplate,
    status: 'SENT' | 'FAILED',
  ): Promise<void> {
    try {
      await this.prisma.notificationLog.create({
        data: {
          channel: channel.slice(0, 10),
          recipient: recipient.slice(0, 160),
          template: template.slice(0, 60),
          status,
        },
      });
    } catch (err: any) {
      this.logger.warn(
        `Gagal menulis NotificationLog (${template} -> ${recipient}): ${err?.message ?? 'unknown'}`,
      );
    }
  }

  async sendEmail(to: string, subject: string, text: string): Promise<void> {
    const host = this.configService.get<string>('SMTP_HOST')?.trim();
    if (!host || host === 'smtp.contoh.id') {
      this.logger.log(`[Dev Email] (${to}) [${subject}]: ${text}`);
      return;
    }

    const port = Number(this.configService.get<string>('SMTP_PORT') || 587);
    const user = this.configService.get<string>('SMTP_USER');
    const pass = this.configService.get<string>('SMTP_PASS');
    const from =
      this.configService.get<string>('SMTP_FROM') ||
      'LootGim <notif@lootgim.id>';

    const transporter = nodemailer.createTransport({
      host,
      port: Number.isFinite(port) && port > 0 ? port : 587,
      secure: port === 465,
      ...(user && pass ? { auth: { user, pass } } : {}),
    });

    await transporter.sendMail({
      from,
      to,
      subject,
      text,
    });
  }

  async executeDelivery(
    data: NotificationJobData,
    attemptInfo?: { attempt: number; maxAttempts: number },
  ): Promise<{ status: 'SENT' | 'FAILED' }> {
    try {
      if (data.channel === 'EMAIL') {
        await this.sendEmail(
          data.recipient,
          data.subject || 'Notifikasi LootGim',
          data.body,
        );
      } else {
        await this.whatsappAdapter.sendMessage(data.recipient, data.body);
      }

      await this.recordLog(data.channel, data.recipient, data.template, 'SENT');
      return { status: 'SENT' };
    } catch (err: any) {
      const isFinalAttempt =
        !attemptInfo || attemptInfo.attempt >= attemptInfo.maxAttempts;

      if (isFinalAttempt) {
        await this.recordLog(
          data.channel,
          data.recipient,
          data.template,
          'FAILED',
        );
      }

      if (attemptInfo) {
        throw err;
      }

      this.logger.warn(
        `Pengiriman langsung notifikasi gagal (${data.channel} -> ${data.recipient}): ${err?.message ?? 'unknown'}`,
      );
      return { status: 'FAILED' };
    }
  }

  async enqueueNotification(data: NotificationJobData): Promise<void> {
    if (!this.notificationsQueue) {
      await this.executeDelivery(data);
      return;
    }

    try {
      await this.notificationsQueue.add(JOB_SEND_NOTIFICATION, data, {
        attempts: NOTIFICATION_MAX_ATTEMPTS,
        backoff: { type: 'exponential', delay: 2000 },
        removeOnComplete: 200,
        removeOnFail: 200,
      });
    } catch (err: any) {
      this.logger.warn(
        `Antrean BullMQ notifications gagal (${err?.message ?? 'unknown'}). Eksekusi langsung.`,
      );
      await this.executeDelivery(data);
    }
  }

  async notifyPaymentSuccess(params: {
    invoiceNo: string;
    total: number;
    buyerName: string;
    buyerEmail: string;
    buyerPhone?: string | null;
  }): Promise<void> {
    const checkUrl = `${this.getFrontendUrl()}/cek-invoice?invoice=${encodeURIComponent(params.invoiceNo)}`;
    const body = [
      `Halo ${params.buyerName},`,
      `Pembayaran untuk pesanan ${params.invoiceNo} sebesar Rp ${params.total.toLocaleString('id-ID')} telah berhasil diterima.`,
      `Kami sedang memproses pengiriman pesanan Anda. Pantau status pesanan di: ${checkUrl}`,
    ].join('\n');

    await this.enqueueNotification({
      channel: 'EMAIL',
      recipient: params.buyerEmail,
      template: 'payment_success',
      subject: `Pembayaran Berhasil - ${params.invoiceNo}`,
      body,
    });

    const normalizedPhone = this.whatsappAdapter.normalizePhone(
      params.buyerPhone,
    );
    if (normalizedPhone) {
      await this.enqueueNotification({
        channel: 'WHATSAPP',
        recipient: normalizedPhone,
        template: 'payment_success',
        body,
      });
    }
  }

  async notifyOrderDelivered(params: {
    invoiceNo: string;
    buyerName: string;
    buyerEmail: string;
    buyerPhone?: string | null;
  }): Promise<void> {
    const orderUrl = `${this.getFrontendUrl()}/cek-invoice?invoice=${encodeURIComponent(params.invoiceNo)}`;
    const body = [
      `Halo ${params.buyerName},`,
      `Produk digital untuk pesanan ${params.invoiceNo} sudah siap diambil.`,
      `Demi keamanan, kode tidak dikirim melalui email atau WhatsApp. Buka tautan akses pesanan Anda di browser atau cek di: ${orderUrl}`,
    ].join('\n');

    await this.enqueueNotification({
      channel: 'EMAIL',
      recipient: params.buyerEmail,
      template: 'order_delivered',
      subject: `Pesanan Siap Diambil - ${params.invoiceNo}`,
      body,
    });

    const normalizedPhone = this.whatsappAdapter.normalizePhone(
      params.buyerPhone,
    );
    if (normalizedPhone) {
      await this.enqueueNotification({
        channel: 'WHATSAPP',
        recipient: normalizedPhone,
        template: 'order_delivered',
        body,
      });
    }
  }

  async notifyClaimOpened(params: {
    claimId: number;
    invoiceNo: string;
    productName: string;
    buyerName: string;
    buyerEmail: string;
    buyerPhone?: string | null;
    sellerEmail?: string | null;
  }): Promise<void> {
    const frontendUrl = this.getFrontendUrl();
    const buyerBody = [
      `Halo ${params.buyerName},`,
      `Klaim garansi #${params.claimId} untuk pesanan ${params.invoiceNo} (${params.productName}) telah dibuka dan diteruskan ke penjual.`,
      `Pantau perkembangan klaim di: ${frontendUrl}/cek-invoice?invoice=${encodeURIComponent(params.invoiceNo)}`,
    ].join('\n');

    await this.enqueueNotification({
      channel: 'EMAIL',
      recipient: params.buyerEmail,
      template: 'claim_opened',
      subject: `Klaim Garansi Dibuka - ${params.invoiceNo}`,
      body: buyerBody,
    });

    const normalizedPhone = this.whatsappAdapter.normalizePhone(
      params.buyerPhone,
    );
    if (normalizedPhone) {
      await this.enqueueNotification({
        channel: 'WHATSAPP',
        recipient: normalizedPhone,
        template: 'claim_opened',
        body: buyerBody,
      });
    }

    if (params.sellerEmail) {
      const sellerBody = [
        `Ada klaim garansi baru #${params.claimId} pada pesanan ${params.invoiceNo} (${params.productName}).`,
        `Segera tinjau dan berikan tanggapan di dashboard penjual: ${frontendUrl}/penjual/klaim`,
      ].join('\n');

      await this.enqueueNotification({
        channel: 'EMAIL',
        recipient: params.sellerEmail,
        template: 'claim_opened',
        subject: `Klaim Garansi Masuk - ${params.invoiceNo}`,
        body: sellerBody,
      });
    }
  }

  async notifyClaimResponded(params: {
    claimId: number;
    invoiceNo: string;
    productName: string;
    buyerName: string;
    buyerEmail: string;
    buyerPhone?: string | null;
    sellerEmail?: string | null;
    summary: string;
  }): Promise<void> {
    const frontendUrl = this.getFrontendUrl();
    const buyerBody = [
      `Halo ${params.buyerName},`,
      `Klaim garansi #${params.claimId} untuk pesanan ${params.invoiceNo} (${params.productName}) telah mendapat pembaruan: ${params.summary}.`,
      `Lihat detail di halaman pesanan: ${frontendUrl}/cek-invoice?invoice=${encodeURIComponent(params.invoiceNo)}`,
    ].join('\n');

    await this.enqueueNotification({
      channel: 'EMAIL',
      recipient: params.buyerEmail,
      template: 'claim_responded',
      subject: `Pembaruan Klaim Garansi #${params.claimId} - ${params.invoiceNo}`,
      body: buyerBody,
    });

    const normalizedPhone = this.whatsappAdapter.normalizePhone(
      params.buyerPhone,
    );
    if (normalizedPhone) {
      await this.enqueueNotification({
        channel: 'WHATSAPP',
        recipient: normalizedPhone,
        template: 'claim_responded',
        body: buyerBody,
      });
    }

    if (params.sellerEmail) {
      const sellerBody = [
        `Klaim garansi #${params.claimId} pada pesanan ${params.invoiceNo} (${params.productName}) telah diperbarui: ${params.summary}.`,
        `Cek riwayat klaim di: ${frontendUrl}/penjual/klaim`,
      ].join('\n');

      await this.enqueueNotification({
        channel: 'EMAIL',
        recipient: params.sellerEmail,
        template: 'claim_responded',
        subject: `Pembaruan Klaim #${params.claimId} - ${params.invoiceNo}`,
        body: sellerBody,
      });
    }
  }

  async notifyWithdrawalProcessed(params: {
    withdrawalId: number;
    recipientEmail: string;
    recipientPhone?: string | null;
    recipientRole: 'SELLER' | 'AFFILIATE';
    amount: number;
    status: 'PAID' | 'REJECTED';
    note?: string | null;
  }): Promise<void> {
    const statusLabel = params.status === 'PAID' ? 'dicairkan' : 'ditolak';
    const noteLine = params.note ? `Catatan admin: ${params.note}` : '';
    const dashboardPath =
      params.recipientRole === 'SELLER' ? '/penjual/penarikan' : '/affiliate';
    const body = [
      `Permintaan penarikan dana #${params.withdrawalId} sebesar Rp ${params.amount.toLocaleString('id-ID')} telah ${statusLabel}.`,
      noteLine,
      `Lihat detail penarikan di: ${this.getFrontendUrl()}${dashboardPath}`,
    ]
      .filter(Boolean)
      .join('\n');

    await this.enqueueNotification({
      channel: 'EMAIL',
      recipient: params.recipientEmail,
      template: 'withdrawal_processed',
      subject: `Status Penarikan Dana #${params.withdrawalId}: ${params.status}`,
      body,
    });

    const normalizedPhone = this.whatsappAdapter.normalizePhone(
      params.recipientPhone,
    );
    if (normalizedPhone) {
      await this.enqueueNotification({
        channel: 'WHATSAPP',
        recipient: normalizedPhone,
        template: 'withdrawal_processed',
        body,
      });
    }
  }
}
