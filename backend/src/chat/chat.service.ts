import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ProductStatus, SellerStatus } from '@prisma/client';
import { createHash, randomBytes } from 'crypto';
import * as nodemailer from 'nodemailer';
import { PrismaService } from '../prisma/prisma.service';
import { CreateChatThreadDto, SendChatMessageDto } from './dto/chat.dto';

@Injectable()
export class ChatService {
  private readonly logger = new Logger(ChatService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
  ) {}

  private hashToken(token: string): string {
    return createHash('sha256').update(token.trim()).digest('hex');
  }

  private get frontendUrl(): string {
    return (
      this.configService.get<string>('FRONTEND_URL') ||
      this.configService.get<string>('APP_URL') ||
      'http://localhost:3000'
    ).replace(/\/+$/, '');
  }

  private isSmtpConfigured(): boolean {
    const host = this.configService.get<string>('SMTP_HOST')?.trim() || '';
    const user = this.configService.get<string>('SMTP_USER')?.trim() || '';
    const pass = this.configService.get<string>('SMTP_PASS')?.trim() || '';
    return (
      Boolean(host) &&
      !host.includes('contoh.id') &&
      Boolean(user) &&
      Boolean(pass) &&
      pass !== 'password_smtp'
    );
  }

  private async sendChatLinkEmail(
    buyerEmail: string,
    buyerName: string,
    storeName: string,
    productName: string,
    chatUrl: string,
  ): Promise<boolean> {
    if (!this.isSmtpConfigured()) {
      this.logger.log(
        `[Dev] Tautan chat untuk ${buyerEmail} (${storeName} - ${productName}): ${chatUrl}`,
      );
      await this.prisma.notificationLog
        ?.create?.({
          data: {
            channel: 'EMAIL',
            recipient: buyerEmail,
            template: 'chat_access_link',
            status: 'SENT',
          },
        })
        .catch(() => undefined);
      return false;
    }

    const host = this.configService.get<string>('SMTP_HOST')!.trim();
    const port = Number(this.configService.get<string>('SMTP_PORT') || 587);
    const user = this.configService.get<string>('SMTP_USER')!.trim();
    const pass = this.configService.get<string>('SMTP_PASS')!.trim();
    const from =
      this.configService.get<string>('SMTP_FROM')?.trim() ||
      `LootGim <${user}>`;

    try {
      const transporter = nodemailer.createTransport({
        host,
        port,
        secure: port === 465,
        auth: { user, pass },
        connectionTimeout: 5000,
      });

      await transporter.sendMail({
        from,
        to: buyerEmail,
        subject: `Tautan Chat Penjual: ${productName} - LootGim`,
        text: `Halo ${buyerName},\n\nPercakapan Anda dengan ${storeName} untuk produk "${productName}" siap digunakan.\nBuka tautan berikut untuk melihat dan membalas pesan:\n${chatUrl}\n\nDemi keamanan, jangan bagikan tautan ini atau bertransaksi di luar platform LootGim.`,
      });

      await this.prisma.notificationLog
        ?.create?.({
          data: {
            channel: 'EMAIL',
            recipient: buyerEmail,
            template: 'chat_access_link',
            status: 'SENT',
          },
        })
        .catch(() => undefined);
      return true;
    } catch (err: any) {
      this.logger.warn(
        `Gagal mengirim email tautan chat ke ${buyerEmail}: ${err?.message ?? 'unknown'}`,
      );
      await this.prisma.notificationLog
        ?.create?.({
          data: {
            channel: 'EMAIL',
            recipient: buyerEmail,
            template: 'chat_access_link',
            status: 'FAILED',
          },
        })
        .catch(() => undefined);
      return false;
    }
  }

  private normalizeMessageBody(raw: string): string {
    const trimmed = raw.trim();
    if (!trimmed) {
      throw new BadRequestException('Pesan tidak boleh kosong');
    }
    if (trimmed.length > 1000) {
      throw new BadRequestException('Pesan maksimal 1000 karakter');
    }
    return trimmed;
  }

  async createThread(dto: CreateChatThreadDto) {
    const product = await this.prisma.product.findUnique({
      where: { id: dto.productId },
      include: {
        seller: {
          select: {
            id: true,
            storeName: true,
            slug: true,
            status: true,
          },
        },
      },
    });

    if (!product || product.status !== ProductStatus.ACTIVE) {
      throw new NotFoundException('Produk tidak ditemukan atau tidak aktif');
    }

    if (product.seller.status !== SellerStatus.VERIFIED) {
      throw new BadRequestException('Toko penjual sedang tidak aktif');
    }

    const buyerName = dto.buyerName.trim();
    if (buyerName.length < 2) {
      throw new BadRequestException('Nama pembeli minimal 2 karakter');
    }
    const buyerEmail = dto.buyerEmail.trim().toLowerCase();
    const initialBody = dto.initialMessage?.trim()
      ? this.normalizeMessageBody(dto.initialMessage)
      : null;

    const rawToken = randomBytes(32).toString('hex');
    const accessTokenHash = this.hashToken(rawToken);

    const existing = await this.prisma.chatThread.findFirst({
      where: {
        productId: product.id,
        sellerId: product.sellerId,
        buyerEmail,
      },
    });

    const thread = await this.prisma.$transaction(async (tx) => {
      const savedThread = existing
        ? await tx.chatThread.update({
            where: { id: existing.id },
            data: {
              buyerName,
              accessTokenHash,
            },
          })
        : await tx.chatThread.create({
            data: {
              productId: product.id,
              sellerId: product.sellerId,
              buyerName,
              buyerEmail,
              accessTokenHash,
            },
          });

      if (initialBody) {
        await tx.chatMessage.create({
          data: {
            threadId: savedThread.id,
            senderRole: 'BUYER',
            body: initialBody,
          },
        });
      }

      return savedThread;
    });

    const chatPath = `/chat/${rawToken}`;
    const chatUrl = `${this.frontendUrl}${chatPath}`;
    const emailSent = await this.sendChatLinkEmail(
      buyerEmail,
      buyerName,
      product.seller.storeName,
      product.name,
      chatUrl,
    );

    return {
      threadId: thread.id,
      accessToken: rawToken,
      chatPath,
      emailSent,
      storeName: product.seller.storeName,
      product: {
        id: product.id,
        name: product.name,
        slug: product.slug,
      },
    };
  }

  async getBuyerThread(token: string) {
    if (!token?.trim()) {
      throw new ForbiddenException('Token chat diperlukan');
    }

    const thread = await this.prisma.chatThread.findFirst({
      where: { accessTokenHash: this.hashToken(token) },
      include: {
        product: {
          select: {
            id: true,
            name: true,
            slug: true,
            seller: {
              select: {
                storeName: true,
                slug: true,
                verifiedBadge: true,
              },
            },
          },
        },
        messages: {
          orderBy: { createdAt: 'asc' },
        },
      },
    });

    if (!thread) {
      throw new NotFoundException('Percakapan tidak ditemukan');
    }

    // Never expose seller personal info beyond storeName/slug/verifiedBadge
    return {
      id: thread.id,
      buyerName: thread.buyerName,
      productId: thread.product.id,
      productName: thread.product.name,
      productSlug: thread.product.slug,
      storeName: thread.product.seller.storeName,
      storeSlug: thread.product.seller.slug,
      sellerVerified: thread.product.seller.verifiedBadge,
      createdAt: thread.createdAt.toISOString(),
      messages: thread.messages.map((m) => ({
        id: m.id,
        senderRole: m.senderRole,
        body: m.body,
        createdAt: m.createdAt.toISOString(),
      })),
    };
  }

  async sendBuyerMessage(token: string, dto: SendChatMessageDto) {
    if (!token?.trim()) {
      throw new ForbiddenException('Token chat diperlukan');
    }

    const body = this.normalizeMessageBody(dto.body);
    const thread = await this.prisma.chatThread.findFirst({
      where: { accessTokenHash: this.hashToken(token) },
      select: { id: true },
    });

    if (!thread) {
      throw new NotFoundException('Percakapan tidak ditemukan');
    }

    const msg = await this.prisma.chatMessage.create({
      data: {
        threadId: thread.id,
        senderRole: 'BUYER',
        body,
      },
    });

    return {
      id: msg.id,
      threadId: msg.threadId,
      senderRole: msg.senderRole,
      body: msg.body,
      createdAt: msg.createdAt.toISOString(),
    };
  }

  async listSellerThreads(userId: number) {
    const seller = await this.prisma.seller.findUnique({
      where: { userId },
      select: { id: true },
    });
    if (!seller) {
      throw new ForbiddenException('Akun penjual tidak ditemukan');
    }

    const threads = await this.prisma.chatThread.findMany({
      where: { sellerId: seller.id },
      orderBy: { createdAt: 'desc' },
      include: {
        product: {
          select: { id: true, name: true, slug: true },
        },
        messages: {
          orderBy: { createdAt: 'asc' },
        },
      },
    });

    const formatted = threads.map((t) => {
      const last = t.messages[t.messages.length - 1] ?? null;
      return {
        id: t.id,
        buyerName: t.buyerName,
        productId: t.product.id,
        productName: t.product.name,
        productSlug: t.product.slug,
        createdAt: t.createdAt.toISOString(),
        lastMessage: last?.body ?? '',
        lastMessageAt: (last?.createdAt ?? t.createdAt).toISOString(),
        messages: t.messages.map((m) => ({
          id: m.id,
          senderRole: m.senderRole,
          body: m.body,
          createdAt: m.createdAt.toISOString(),
        })),
      };
    });

    return formatted.sort(
      (a, b) =>
        new Date(b.lastMessageAt).getTime() -
        new Date(a.lastMessageAt).getTime(),
    );
  }

  async sendSellerMessage(
    userId: number,
    threadId: number,
    dto: SendChatMessageDto,
  ) {
    const seller = await this.prisma.seller.findUnique({
      where: { userId },
      select: { id: true },
    });
    if (!seller) {
      throw new ForbiddenException('Akun penjual tidak ditemukan');
    }

    const body = this.normalizeMessageBody(dto.body);
    const thread = await this.prisma.chatThread.findUnique({
      where: { id: threadId },
      select: { id: true, sellerId: true },
    });

    if (!thread) {
      throw new NotFoundException('Percakapan tidak ditemukan');
    }
    if (thread.sellerId !== seller.id) {
      throw new ForbiddenException('Anda tidak berhak membalas percakapan ini');
    }

    const msg = await this.prisma.chatMessage.create({
      data: {
        threadId: thread.id,
        senderRole: 'SELLER',
        body,
      },
    });

    return {
      id: msg.id,
      threadId: msg.threadId,
      senderRole: msg.senderRole,
      body: msg.body,
      createdAt: msg.createdAt.toISOString(),
    };
  }
}
