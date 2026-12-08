import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import {
  ClaimStatus,
  EscrowStatus,
  LedgerType,
  OrderStatus,
  Role,
} from '@prisma/client';
import { createHash, randomUUID } from 'crypto';
import * as fs from 'fs/promises';
import * as path from 'path';
import { JwtPayload } from '../auth/auth.types';
import { NotificationsService } from '../notifications/notifications.service';
import { MidtransService } from '../orders/midtrans.service';
import { OrdersEscrowService } from '../orders/orders-escrow.service';
import { PrismaService } from '../prisma/prisma.service';
import {
  AdminDecideClaimDto,
  EscalateClaimDto,
  OpenClaimDto,
  RespondClaimDto,
} from './dto/claims.dto';

export const MAX_CLAIM_EVIDENCE_FILES = 3;
export const MAX_CLAIM_EVIDENCE_SIZE_BYTES = 5 * 1024 * 1024;
const ALLOWED_CLAIM_MIME_TO_EXT: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/png': '.png',
  'application/pdf': '.pdf',
};
const CLAIMS_UPLOAD_DIR = path.resolve(process.cwd(), 'uploads', 'claims');
const ACTIVE_CLAIM_STATUSES: ClaimStatus[] = [
  ClaimStatus.OPEN,
  ClaimStatus.RESPONDED,
  ClaimStatus.ESCALATED,
];

@Injectable()
export class ClaimsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
    @Optional() private readonly midtransService?: MidtransService,
    @Optional() private readonly escrowService?: OrdersEscrowService,
    @Optional() private readonly jwtService?: JwtService,
    @Optional() private readonly notificationsService?: NotificationsService,
  ) {}

  private async resolveNotificationTargets(
    sellerId: number,
    orderId: number,
  ): Promise<{ buyerPhone: string | null; sellerEmail: string | null }> {
    const [seller, order] = await Promise.all([
      this.prisma.seller.findUnique({
        where: { id: sellerId },
        select: { user: { select: { email: true } } },
      }),
      this.prisma.order.findUnique({
        where: { id: orderId },
        select: { buyerPhone: true },
      }),
    ]);

    return {
      buyerPhone: order?.buyerPhone ?? null,
      sellerEmail: seller?.user?.email ?? null,
    };
  }

  private async dispatchClaimNotification(params: {
    event: 'opened' | 'responded';
    claimView: any;
    sellerId: number;
    orderId: number;
    summary?: string;
  }) {
    if (!this.notificationsService || !params.claimView) return;
    const targets = await this.resolveNotificationTargets(
      params.sellerId,
      params.orderId,
    );

    if (params.event === 'opened') {
      await this.notificationsService.notifyClaimOpened({
        claimId: params.claimView.id,
        invoiceNo: params.claimView.invoiceNo,
        productName: params.claimView.productName,
        buyerName: params.claimView.buyerName,
        buyerEmail: params.claimView.buyerEmail,
        buyerPhone: targets.buyerPhone,
        sellerEmail: targets.sellerEmail,
      });
      return;
    }

    await this.notificationsService.notifyClaimResponded({
      claimId: params.claimView.id,
      invoiceNo: params.claimView.invoiceNo,
      productName: params.claimView.productName,
      buyerName: params.claimView.buyerName,
      buyerEmail: params.claimView.buyerEmail,
      buyerPhone: targets.buyerPhone,
      sellerEmail: targets.sellerEmail,
      summary: params.summary ?? 'Terdapat pembaruan pada klaim garansi',
    });
  }

  private hashToken(token: string): string {
    return createHash('sha256').update(token.trim()).digest('hex');
  }

  private async storeEvidenceFiles(
    files?: Express.Multer.File[],
  ): Promise<string[]> {
    if (!files || files.length === 0) return [];
    if (files.length > MAX_CLAIM_EVIDENCE_FILES) {
      throw new BadRequestException(
        `Maksimal ${MAX_CLAIM_EVIDENCE_FILES} file bukti per klaim`,
      );
    }

    for (const file of files) {
      if (!ALLOWED_CLAIM_MIME_TO_EXT[file.mimetype]) {
        throw new BadRequestException(
          'Format bukti hanya boleh JPG, PNG, atau PDF',
        );
      }
      if (file.size > MAX_CLAIM_EVIDENCE_SIZE_BYTES) {
        throw new BadRequestException('Ukuran tiap file bukti maksimal 5 MB');
      }
    }

    await fs.mkdir(CLAIMS_UPLOAD_DIR, { recursive: true });
    const urls: string[] = [];

    for (const file of files) {
      const ext = ALLOWED_CLAIM_MIME_TO_EXT[file.mimetype];
      const filename = `${randomUUID()}${ext}`;
      await fs.writeFile(path.join(CLAIMS_UPLOAD_DIR, filename), file.buffer);
      urls.push(`/api/claims/evidence/${filename}`);
    }

    return urls;
  }

  private async enrichClaims(
    claims: {
      id: number;
      orderItemId: number;
      buyerEmail: string;
      reason: string;
      status: ClaimStatus;
      previousStatus: OrderStatus;
      resolvedNote: string | null;
      createdAt: Date;
      updatedAt: Date;
      orderItem: {
        id: number;
        orderId: number;
        productId: number;
        variantId: number;
        sellerId: number;
        qty: number;
        lineTotal: number;
        sellerEarning: number;
        escrowStatus: EscrowStatus;
        order: {
          id: number;
          invoiceNo: string;
          buyerName: string;
          buyerEmail: string;
          status: OrderStatus;
          total: number;
        };
      };
      messages: {
        id: number;
        senderRole: string;
        body: string;
        evidenceUrl: string | null;
        createdAt: Date;
      }[];
    }[],
  ) {
    if (claims.length === 0) return [];

    const productIds = [
      ...new Set(claims.map((c) => c.orderItem.productId)),
    ];
    const variantIds = [
      ...new Set(claims.map((c) => c.orderItem.variantId)),
    ];
    const sellerIds = [...new Set(claims.map((c) => c.orderItem.sellerId))];

    const [products, variants, sellers] = await Promise.all([
      this.prisma.product.findMany({
        where: { id: { in: productIds } },
        select: { id: true, name: true, slug: true },
      }),
      this.prisma.productVariant.findMany({
        where: { id: { in: variantIds } },
        select: { id: true, name: true },
      }),
      this.prisma.seller.findMany({
        where: { id: { in: sellerIds } },
        select: { id: true, storeName: true, slug: true },
      }),
    ]);

    const productMap = new Map(products.map((p) => [p.id, p]));
    const variantMap = new Map(variants.map((v) => [v.id, v]));
    const sellerMap = new Map(sellers.map((s) => [s.id, s]));

    return claims.map((claim) => ({
      id: claim.id,
      orderItemId: claim.orderItemId,
      invoiceNo: claim.orderItem.order.invoiceNo,
      orderStatus: claim.orderItem.order.status,
      productName:
        productMap.get(claim.orderItem.productId)?.name ?? 'Produk Digital',
      productSlug: productMap.get(claim.orderItem.productId)?.slug ?? '',
      variantName:
        variantMap.get(claim.orderItem.variantId)?.name ?? 'Varian',
      sellerName: sellerMap.get(claim.orderItem.sellerId)?.storeName ?? 'Toko',
      buyerName: claim.orderItem.order.buyerName,
      buyerEmail: claim.buyerEmail,
      qty: claim.orderItem.qty,
      lineTotal: claim.orderItem.lineTotal,
      sellerEarning: claim.orderItem.sellerEarning,
      escrowStatus: claim.orderItem.escrowStatus,
      reason: claim.reason,
      status: claim.status,
      previousStatus: claim.previousStatus,
      resolvedNote: claim.resolvedNote,
      createdAt: claim.createdAt.toISOString(),
      updatedAt: claim.updatedAt.toISOString(),
      messages: claim.messages.map((m) => ({
        id: m.id,
        senderRole: m.senderRole,
        body: m.body,
        evidenceUrl: m.evidenceUrl,
        createdAt: m.createdAt.toISOString(),
      })),
    }));
  }

  private async fetchClaimsWhere(where: Record<string, unknown>) {
    const claims = await this.prisma.claim.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        orderItem: {
          include: {
            order: {
              select: {
                id: true,
                invoiceNo: true,
                buyerName: true,
                buyerEmail: true,
                status: true,
                total: true,
              },
            },
          },
        },
        messages: {
          orderBy: { createdAt: 'asc' },
        },
      },
    });
    return this.enrichClaims(claims);
  }

  async openClaim(
    invoiceNo: string,
    token: string | undefined,
    dto: OpenClaimDto,
    files?: Express.Multer.File[],
  ) {
    if (!token?.trim()) {
      throw new ForbiddenException('Token akses pesanan diperlukan');
    }

    const normalizedInvoice = invoiceNo.trim().toUpperCase();
    const order = await this.prisma.order.findUnique({
      where: { invoiceNo: normalizedInvoice },
      include: { items: true },
    });

    if (!order) {
      throw new NotFoundException('Invoice tidak ditemukan');
    }
    if (this.hashToken(token) !== order.accessTokenHash) {
      throw new ForbiddenException('Token akses pesanan tidak valid');
    }

    if (
      order.status !== OrderStatus.DELIVERED &&
      order.status !== OrderStatus.COMPLETED &&
      order.status !== OrderStatus.DISPUTED
    ) {
      throw new BadRequestException(
        'Klaim garansi hanya dapat dibuka pada pesanan yang sudah dikirim atau selesai',
      );
    }

    const targetItem = order.items.find((i) => i.id === dto.orderItemId);
    if (!targetItem) {
      throw new NotFoundException('Item pesanan tidak ditemukan');
    }
    if (targetItem.escrowStatus === EscrowStatus.REFUNDED) {
      throw new BadRequestException('Item pesanan ini sudah di-refund');
    }

    const existingActive = await this.prisma.claim.findFirst({
      where: {
        orderItemId: targetItem.id,
        status: { in: ACTIVE_CLAIM_STATUSES },
      },
    });
    if (existingActive) {
      throw new ConflictException(
        'Item ini masih memiliki klaim garansi yang aktif',
      );
    }

    const product = await this.prisma.product.findUnique({
      where: { id: targetItem.productId },
      select: { id: true, warrantyDays: true },
    });
    const warrantyDays = product?.warrantyDays ?? 0;
    if (warrantyDays <= 0 || !order.deliveredAt) {
      throw new BadRequestException(
        'Produk pada item ini tidak memiliki masa garansi',
      );
    }

    const deadline =
      targetItem.warrantyUntil ??
      new Date(order.deliveredAt.getTime() + warrantyDays * 24 * 3600 * 1000);
    if (new Date() > deadline) {
      throw new BadRequestException('Masa garansi untuk produk ini sudah berakhir');
    }

    const evidenceUrls = await this.storeEvidenceFiles(files);
    const trimmedReason = dto.reason.trim();
    if (trimmedReason.length < 20) {
      throw new BadRequestException('Alasan klaim minimal 20 karakter');
    }

    let previousStatus: OrderStatus = order.status;
    if (order.status === OrderStatus.DISPUTED) {
      const siblingClaim = await this.prisma.claim.findFirst({
        where: {
          orderItem: { orderId: order.id },
          status: { in: ACTIVE_CLAIM_STATUSES },
        },
        select: { previousStatus: true },
      });
      previousStatus = siblingClaim?.previousStatus ?? OrderStatus.DELIVERED;
    }

    const created = await this.prisma.$transaction(async (tx) => {
      const claim = await tx.claim.create({
        data: {
          orderItemId: targetItem.id,
          buyerEmail: order.buyerEmail,
          reason: trimmedReason,
          status: ClaimStatus.OPEN,
          previousStatus,
        },
      });

      await tx.claimMessage.create({
        data: {
          claimId: claim.id,
          senderRole: 'BUYER',
          body: trimmedReason,
          evidenceUrl: evidenceUrls[0] ?? null,
        },
      });

      for (const extraUrl of evidenceUrls.slice(1)) {
        await tx.claimMessage.create({
          data: {
            claimId: claim.id,
            senderRole: 'BUYER',
            body: 'Lampiran bukti tambahan',
            evidenceUrl: extraUrl,
          },
        });
      }

      if (order.status !== OrderStatus.DISPUTED) {
        await tx.order.update({
          where: { id: order.id },
          data: { status: OrderStatus.DISPUTED },
        });
      }

      return claim;
    });

    await this.escrowService?.cancelAutoRelease(order.invoiceNo);

    const list = await this.fetchClaimsWhere({ id: created.id });
    const claimView = list[0];
    await this.dispatchClaimNotification({
      event: 'opened',
      claimView,
      sellerId: targetItem.sellerId,
      orderId: order.id,
    });
    return claimView;
  }

  async listBuyerClaims(invoiceNo: string, token?: string) {
    if (!token?.trim()) {
      throw new ForbiddenException('Token akses pesanan diperlukan');
    }

    const order = await this.prisma.order.findUnique({
      where: { invoiceNo: invoiceNo.trim().toUpperCase() },
      select: { id: true, accessTokenHash: true },
    });

    if (!order) {
      throw new NotFoundException('Invoice tidak ditemukan');
    }
    if (this.hashToken(token) !== order.accessTokenHash) {
      throw new ForbiddenException('Token akses pesanan tidak valid');
    }

    return this.fetchClaimsWhere({ orderItem: { orderId: order.id } });
  }

  async listSellerClaims(userId: number) {
    const seller = await this.prisma.seller.findUnique({
      where: { userId },
      select: { id: true },
    });
    if (!seller) {
      throw new ForbiddenException('Akun penjual tidak ditemukan');
    }

    return this.fetchClaimsWhere({ orderItem: { sellerId: seller.id } });
  }

  async listAdminClaims(status?: ClaimStatus) {
    return this.fetchClaimsWhere(status ? { status } : {});
  }

  async respondBySeller(
    userId: number,
    claimId: number,
    dto: RespondClaimDto,
    files?: Express.Multer.File[],
  ) {
    const seller = await this.prisma.seller.findUnique({
      where: { userId },
      select: { id: true },
    });
    if (!seller) {
      throw new ForbiddenException('Akun penjual tidak ditemukan');
    }

    const claim = await this.prisma.claim.findUnique({
      where: { id: claimId },
      include: { orderItem: true },
    });
    if (!claim) {
      throw new NotFoundException('Klaim garansi tidak ditemukan');
    }
    if (claim.orderItem.sellerId !== seller.id) {
      throw new ForbiddenException('Anda tidak berhak mengakses klaim ini');
    }
    if (
      claim.status !== ClaimStatus.OPEN &&
      claim.status !== ClaimStatus.RESPONDED
    ) {
      throw new BadRequestException(
        `Klaim berstatus ${claim.status} tidak dapat ditanggapi lagi`,
      );
    }

    const evidenceUrls = await this.storeEvidenceFiles(files);
    const body = dto.body.trim();

    await this.prisma.$transaction(async (tx) => {
      await tx.claimMessage.create({
        data: {
          claimId: claim.id,
          senderRole: 'SELLER',
          body,
          evidenceUrl: evidenceUrls[0] ?? null,
        },
      });

      for (const extraUrl of evidenceUrls.slice(1)) {
        await tx.claimMessage.create({
          data: {
            claimId: claim.id,
            senderRole: 'SELLER',
            body: 'Lampiran bukti penjual',
            evidenceUrl: extraUrl,
          },
        });
      }

      await tx.claim.update({
        where: { id: claim.id },
        data: { status: ClaimStatus.RESPONDED },
      });
    });

    const updated = await this.fetchClaimsWhere({ id: claim.id });
    const claimView = updated[0];
    await this.dispatchClaimNotification({
      event: 'responded',
      claimView,
      sellerId: claim.orderItem.sellerId,
      orderId: claim.orderItem.orderId,
      summary: 'Penjual telah menanggapi klaim garansi Anda',
    });
    return claimView;
  }

  async approveBySeller(userId: number, claimId: number) {
    const seller = await this.prisma.seller.findUnique({
      where: { userId },
      select: { id: true },
    });
    if (!seller) {
      throw new ForbiddenException('Akun penjual tidak ditemukan');
    }

    const claim = await this.prisma.claim.findUnique({
      where: { id: claimId },
      include: { orderItem: true },
    });
    if (!claim) {
      throw new NotFoundException('Klaim garansi tidak ditemukan');
    }
    if (claim.orderItem.sellerId !== seller.id) {
      throw new ForbiddenException('Anda tidak berhak menyetujui klaim ini');
    }

    return this.resolveClaimForBuyer(
      claim.id,
      'Klaim disetujui oleh penjual',
      'SELLER',
    );
  }

  async escalateByBuyer(
    claimId: number,
    token: string | undefined,
    dto: EscalateClaimDto,
  ) {
    const resolvedToken = token?.trim() || dto.token?.trim();
    if (!resolvedToken) {
      throw new ForbiddenException('Token akses pesanan diperlukan');
    }

    const claim = await this.prisma.claim.findUnique({
      where: { id: claimId },
      include: {
        orderItem: {
          include: {
            order: { select: { accessTokenHash: true } },
          },
        },
      },
    });
    if (!claim) {
      throw new NotFoundException('Klaim garansi tidak ditemukan');
    }
    if (this.hashToken(resolvedToken) !== claim.orderItem.order.accessTokenHash) {
      throw new ForbiddenException('Token akses pesanan tidak valid');
    }
    if (
      claim.status !== ClaimStatus.OPEN &&
      claim.status !== ClaimStatus.RESPONDED
    ) {
      throw new BadRequestException(
        `Klaim berstatus ${claim.status} tidak dapat dieskalasi ke admin`,
      );
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.claim.update({
        where: { id: claim.id },
        data: { status: ClaimStatus.ESCALATED },
      });

      await tx.claimMessage.create({
        data: {
          claimId: claim.id,
          senderRole: 'BUYER',
          body: dto.note?.trim() || 'Pembeli meminta mediasi admin.',
        },
      });
    });

    const updated = await this.fetchClaimsWhere({ id: claim.id });
    const claimView = updated[0];
    await this.dispatchClaimNotification({
      event: 'responded',
      claimView,
      sellerId: claim.orderItem.sellerId,
      orderId: claim.orderItem.orderId,
      summary: 'Klaim dieskalasi ke mediasi admin',
    });
    return claimView;
  }

  async decideByAdmin(claimId: number, dto: AdminDecideClaimDto) {
    const claim = await this.prisma.claim.findUnique({
      where: { id: claimId },
      select: { id: true, status: true },
    });
    if (!claim) {
      throw new NotFoundException('Klaim garansi tidak ditemukan');
    }
    if (!ACTIVE_CLAIM_STATUSES.includes(claim.status)) {
      throw new BadRequestException(
        `Klaim berstatus ${claim.status} sudah diputuskan sebelumnya`,
      );
    }

    if (dto.decision === 'RESOLVED_BUYER') {
      return this.resolveClaimForBuyer(
        claim.id,
        dto.resolvedNote?.trim() || 'Klaim diterima oleh admin (refund pembeli)',
        'ADMIN',
      );
    }

    return this.resolveClaimForSeller(
      claim.id,
      dto.resolvedNote?.trim() || 'Klaim ditolak oleh admin (dana untuk penjual)',
    );
  }

  private async resolveClaimForBuyer(
    claimId: number,
    resolvedNote: string,
    actorRole: 'SELLER' | 'ADMIN',
  ) {
    const claim = await this.prisma.claim.findUnique({
      where: { id: claimId },
      include: {
        orderItem: {
          include: {
            order: {
              include: {
                items: true,
                refunds: true,
              },
            },
          },
        },
      },
    });

    if (!claim) {
      throw new NotFoundException('Klaim garansi tidak ditemukan');
    }
    if (!ACTIVE_CLAIM_STATUSES.includes(claim.status)) {
      throw new BadRequestException(
        `Klaim berstatus ${claim.status} sudah selesai diproses`,
      );
    }

    const orderItem = claim.orderItem;
    const order = orderItem.order;
    const refundedSoFar = order.refunds.reduce((sum, r) => sum + r.amount, 0);
    const refundAmount = Math.min(
      orderItem.lineTotal,
      Math.max(0, order.total - refundedSoFar),
    );

    const midtransRefund =
      refundAmount > 0 && this.midtransService
        ? await this.midtransService.refundTransaction(
            order.invoiceNo,
            refundAmount,
            resolvedNote,
          )
        : { status: 'PENDING' as const };

    let nextOrderStatus: OrderStatus | null = null;

    await this.prisma.$transaction(async (tx) => {
      await tx.claim.update({
        where: { id: claim.id },
        data: {
          status: ClaimStatus.RESOLVED_BUYER,
          resolvedNote,
        },
      });

      await tx.claimMessage.create({
        data: {
          claimId: claim.id,
          senderRole: actorRole,
          body: resolvedNote,
        },
      });

      if (orderItem.escrowStatus === EscrowStatus.HELD) {
        await tx.seller.update({
          where: { id: orderItem.sellerId },
          data: { balanceHeld: { decrement: orderItem.sellerEarning } },
        });
      } else if (orderItem.escrowStatus === EscrowStatus.RELEASED) {
        await tx.seller.update({
          where: { id: orderItem.sellerId },
          data: { balanceAvailable: { decrement: orderItem.sellerEarning } },
        });
      }

      await tx.orderItem.update({
        where: { id: orderItem.id },
        data: { escrowStatus: EscrowStatus.REFUNDED },
      });

      await tx.ledgerEntry.create({
        data: {
          sellerId: orderItem.sellerId,
          orderItemId: orderItem.id,
          type: LedgerType.REFUND_DEDUCT,
          amount: orderItem.sellerEarning,
          note: `Refund klaim #${claim.id} order ${order.invoiceNo}`,
        },
      });

      await tx.refund.create({
        data: {
          orderId: order.id,
          amount: refundAmount,
          reason: resolvedNote,
          status: midtransRefund.status,
        },
      });

      const allRefunded = order.items.every((item) =>
        item.id === orderItem.id
          ? true
          : item.escrowStatus === EscrowStatus.REFUNDED,
      );

      if (allRefunded) {
        nextOrderStatus = OrderStatus.REFUNDED;
        await tx.order.update({
          where: { id: order.id },
          data: { status: OrderStatus.REFUNDED },
        });
      } else {
        const remainingActiveCount = await tx.claim.count({
          where: {
            id: { not: claim.id },
            orderItem: { orderId: order.id },
            status: { in: ACTIVE_CLAIM_STATUSES },
          },
        });
        if (remainingActiveCount === 0) {
          nextOrderStatus = claim.previousStatus;
          await tx.order.update({
            where: { id: order.id },
            data: { status: claim.previousStatus },
          });
        }
      }
    });

    if (nextOrderStatus === OrderStatus.DELIVERED) {
      const remainingHours = order.releaseAt
        ? Math.max(0, (order.releaseAt.getTime() - Date.now()) / 3600000)
        : undefined;
      await this.escrowService?.scheduleAutoRelease(
        order.id,
        order.invoiceNo,
        remainingHours,
      );
    }

    const updated = await this.fetchClaimsWhere({ id: claim.id });
    return updated[0];
  }

  private async resolveClaimForSeller(claimId: number, resolvedNote: string) {
    const claim = await this.prisma.claim.findUnique({
      where: { id: claimId },
      include: {
        orderItem: {
          include: {
            order: {
              select: {
                id: true,
                invoiceNo: true,
                releaseAt: true,
              },
            },
          },
        },
      },
    });

    if (!claim) {
      throw new NotFoundException('Klaim garansi tidak ditemukan');
    }
    if (!ACTIVE_CLAIM_STATUSES.includes(claim.status)) {
      throw new BadRequestException(
        `Klaim berstatus ${claim.status} sudah selesai diproses`,
      );
    }

    const order = claim.orderItem.order;
    let restoredToDelivered = false;

    await this.prisma.$transaction(async (tx) => {
      await tx.claim.update({
        where: { id: claim.id },
        data: {
          status: ClaimStatus.RESOLVED_SELLER,
          resolvedNote,
        },
      });

      await tx.claimMessage.create({
        data: {
          claimId: claim.id,
          senderRole: 'ADMIN',
          body: resolvedNote,
        },
      });

      const remainingActiveCount = await tx.claim.count({
        where: {
          id: { not: claim.id },
          orderItem: { orderId: order.id },
          status: { in: ACTIVE_CLAIM_STATUSES },
        },
      });

      if (remainingActiveCount === 0) {
        await tx.order.update({
          where: { id: order.id },
          data: { status: claim.previousStatus },
        });
        restoredToDelivered = claim.previousStatus === OrderStatus.DELIVERED;
      }
    });

    if (restoredToDelivered) {
      const remainingHours = order.releaseAt
        ? Math.max(0, (order.releaseAt.getTime() - Date.now()) / 3600000)
        : undefined;
      await this.escrowService?.scheduleAutoRelease(
        order.id,
        order.invoiceNo,
        remainingHours,
      );
    }

    const updated = await this.fetchClaimsWhere({ id: claim.id });
    return updated[0];
  }

  async getEvidenceFile(
    filename: string,
    token?: string,
    accessCookie?: string,
  ): Promise<string> {
    const safeName = path.basename(filename);
    if (!/^[a-f0-9-]+\.(jpg|png|pdf)$/i.test(safeName)) {
      throw new BadRequestException('Nama berkas bukti tidak valid');
    }

    const message = await this.prisma.claimMessage.findFirst({
      where: { evidenceUrl: `/api/claims/evidence/${safeName}` },
      include: {
        claim: {
          include: {
            orderItem: {
              include: {
                order: { select: { accessTokenHash: true } },
              },
            },
          },
        },
      },
    });

    if (!message) {
      throw new NotFoundException('Berkas bukti tidak ditemukan');
    }

    let authorized = false;
    if (
      token?.trim() &&
      this.hashToken(token) === message.claim.orderItem.order.accessTokenHash
    ) {
      authorized = true;
    } else if (accessCookie && this.jwtService) {
      try {
        const secret =
          this.configService.get<string>('JWT_ACCESS_SECRET') ||
          'dev-access-secret';
        const payload = this.jwtService.verify<JwtPayload>(accessCookie, {
          secret,
        });
        if (payload.role === Role.ADMIN) {
          authorized = true;
        } else if (payload.role === Role.SELLER) {
          const seller = await this.prisma.seller.findUnique({
            where: { userId: payload.sub },
            select: { id: true },
          });
          if (seller?.id === message.claim.orderItem.sellerId) {
            authorized = true;
          }
        }
      } catch {
        authorized = false;
      }
    }

    if (!authorized) {
      throw new ForbiddenException(
        'Anda tidak berhak mengunduh berkas bukti ini',
      );
    }

    const fullPath = path.join(CLAIMS_UPLOAD_DIR, safeName);
    await fs.access(fullPath).catch(() => {
      throw new NotFoundException('Berkas bukti tidak ditemukan');
    });
    return fullPath;
  }
}
