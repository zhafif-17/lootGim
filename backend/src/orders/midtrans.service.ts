import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHash, timingSafeEqual } from 'crypto';
import * as https from 'https';

export interface CreateSnapParams {
  invoiceNo: string;
  grossAmount: number;
  buyerName: string;
  buyerEmail: string;
  buyerPhone: string;
  items: {
    id: string;
    name: string;
    price: number;
    quantity: number;
  }[];
  discount?: number;
}

export interface CreateSnapResult {
  configured: boolean;
  snapToken: string | null;
  redirectUrl: string | null;
}

export interface MidtransTransactionStatus {
  transactionStatus: string;
  fraudStatus?: string;
  grossAmount: number;
  paymentType?: string;
  transactionId?: string;
  rawPayload: Record<string, unknown>;
}

@Injectable()
export class MidtransService {
  private readonly logger = new Logger(MidtransService.name);

  constructor(private readonly configService: ConfigService) {}

  private get serverKey(): string {
    return this.configService.get<string>('MIDTRANS_SERVER_KEY')?.trim() || '';
  }

  private get signatureSecretKey(): string {
    const dedicated =
      this.configService.get<string>('MIDTRANS_SIGNATURE_SECRET_KEY')?.trim() ||
      '';
    return dedicated || this.serverKey;
  }

  private get isProduction(): boolean {
    return this.configService.get<string>('MIDTRANS_IS_PRODUCTION') === 'true';
  }

  private get frontendUrl(): string {
    return (
      this.configService.get<string>('FRONTEND_URL') ||
      this.configService.get<string>('APP_URL') ||
      'http://localhost:3000'
    ).replace(/\/+$/, '');
  }

  getSnapRedirectUrl(snapToken: string): string {
    const base = this.isProduction
      ? 'https://app.midtrans.com'
      : 'https://app.sandbox.midtrans.com';
    return `${base}/snap/v4/redirection/${encodeURIComponent(snapToken)}`;
  }

  isConfigured(): boolean {
    return (
      Boolean(this.serverKey) &&
      !this.serverKey.includes('xxxxxxxx')
    );
  }

  verifyWebhookSignature(payload: {
    order_id: string;
    status_code: string;
    gross_amount: string;
    signature_key: string;
  }): boolean {
    const signingKey = this.signatureSecretKey;
    if (!signingKey || !payload.signature_key) {
      return false;
    }

    const expectedHex = createHash('sha512')
      .update(
        `${payload.order_id}${payload.status_code}${payload.gross_amount}${signingKey}`,
      )
      .digest('hex')
      .toLowerCase();

    const receivedHex = payload.signature_key.trim().toLowerCase();
    if (expectedHex.length !== receivedHex.length) {
      return false;
    }

    try {
      return timingSafeEqual(
        Buffer.from(expectedHex, 'utf8'),
        Buffer.from(receivedHex, 'utf8'),
      );
    } catch {
      return false;
    }
  }

  async createSnapTransaction(
    params: CreateSnapParams,
  ): Promise<CreateSnapResult> {
    if (!this.isConfigured() || params.grossAmount <= 0) {
      return {
        configured: false,
        snapToken: null,
        redirectUrl: null,
      };
    }

    const endpoint = this.isProduction
      ? 'https://app.midtrans.com/snap/v1/transactions'
      : 'https://app.sandbox.midtrans.com/snap/v1/transactions';

    const authHeader = `Basic ${Buffer.from(`${this.serverKey}:`).toString('base64')}`;

    const itemDetails = params.items.map((item) => ({
      id: item.id,
      price: item.price,
      quantity: item.quantity,
      name: item.name.slice(0, 50),
    }));

    if (params.discount && params.discount > 0) {
      itemDetails.push({
        id: 'VOUCHER',
        price: -params.discount,
        quantity: 1,
        name: 'Diskon Voucher',
      });
    }

    const callbackUrl = `${this.frontendUrl}/pembayaran/${encodeURIComponent(params.invoiceNo)}`;
    const body = {
      transaction_details: {
        order_id: params.invoiceNo,
        gross_amount: params.grossAmount,
      },
      item_details: itemDetails,
      customer_details: {
        first_name: params.buyerName,
        email: params.buyerEmail,
        phone: params.buyerPhone,
      },
      callbacks: {
        finish: callbackUrl,
        error: callbackUrl,
        pending: callbackUrl,
      },
    };

    try {
      const { statusCode, rawBody } = await this.requestMidtransJson(
        endpoint,
        'POST',
        authHeader,
        body,
      );

      if (statusCode < 200 || statusCode >= 300) {
        this.logger.warn(
          `Midtrans Snap gagal untuk ${params.invoiceNo}: HTTP ${statusCode} ${rawBody}`,
        );
        return { configured: true, snapToken: null, redirectUrl: null };
      }

      const data = JSON.parse(rawBody) as {
        token?: string;
        redirect_url?: string;
      };

      return {
        configured: true,
        snapToken: data.token ?? null,
        redirectUrl: data.redirect_url ?? null,
      };
    } catch (err: any) {
      this.logger.warn(
        `Midtrans Snap error untuk ${params.invoiceNo}: ${err?.message ?? 'unknown'}`,
      );
      return { configured: true, snapToken: null, redirectUrl: null };
    }
  }

  async getTransactionStatus(
    invoiceNo: string,
  ): Promise<MidtransTransactionStatus | null> {
    if (!this.isConfigured()) {
      return null;
    }

    const endpoint = this.isProduction
      ? `https://api.midtrans.com/v2/${encodeURIComponent(invoiceNo)}/status`
      : `https://api.sandbox.midtrans.com/v2/${encodeURIComponent(invoiceNo)}/status`;
    const authHeader = `Basic ${Buffer.from(`${this.serverKey}:`).toString('base64')}`;

    try {
      const { statusCode, rawBody } = await this.requestMidtransJson(
        endpoint,
        'GET',
        authHeader,
      );

      if (statusCode < 200 || statusCode >= 300) {
        return null;
      }

      const data = JSON.parse(rawBody) as Record<string, unknown>;
      const txStatus =
        typeof data.transaction_status === 'string'
          ? data.transaction_status.toLowerCase()
          : '';
      if (!txStatus) {
        return null;
      }

      const grossAmount = Math.round(Number(data.gross_amount));
      if (Number.isNaN(grossAmount)) {
        return null;
      }

      return {
        transactionStatus: txStatus,
        fraudStatus:
          typeof data.fraud_status === 'string'
            ? data.fraud_status.toLowerCase()
            : undefined,
        grossAmount,
        paymentType:
          typeof data.payment_type === 'string' ? data.payment_type : undefined,
        transactionId:
          typeof data.transaction_id === 'string'
            ? data.transaction_id
            : undefined,
        rawPayload: data,
      };
    } catch {
      return null;
    }
  }

  async refundTransaction(
    invoiceNo: string,
    amount: number,
    reason: string,
  ): Promise<{
    attempted: boolean;
    status: 'PROCESSED' | 'PENDING';
    rawStatusCode: number | null;
    message: string;
  }> {
    if (!this.isConfigured() || amount <= 0) {
      return {
        attempted: false,
        status: 'PENDING',
        rawStatusCode: null,
        message: 'Midtrans tidak aktif atau nominal refund nol',
      };
    }

    const endpoint = this.isProduction
      ? `https://api.midtrans.com/v2/${encodeURIComponent(invoiceNo)}/refund`
      : `https://api.sandbox.midtrans.com/v2/${encodeURIComponent(invoiceNo)}/refund`;
    const authHeader = `Basic ${Buffer.from(`${this.serverKey}:`).toString('base64')}`;

    try {
      const { statusCode, rawBody } = await this.requestMidtransJson(
        endpoint,
        'POST',
        authHeader,
        {
          refund_key: `refund-${invoiceNo}-${Date.now()}`,
          amount,
          reason: reason.slice(0, 255),
        },
      );

      let parsed: Record<string, unknown> = {};
      try {
        parsed = JSON.parse(rawBody) as Record<string, unknown>;
      } catch {
        // Ignore invalid JSON
      }

      const apiCode = String(parsed.status_code ?? statusCode);
      if (statusCode >= 200 && statusCode < 300 && apiCode.startsWith('2')) {
        return {
          attempted: true,
          status: 'PROCESSED',
          rawStatusCode: statusCode,
          message: String(parsed.status_message ?? 'Refund Midtrans diproses'),
        };
      }

      this.logger.warn(
        `Midtrans refund untuk ${invoiceNo} berstatus PENDING (HTTP ${statusCode}): ${rawBody}`,
      );
      return {
        attempted: true,
        status: 'PENDING',
        rawStatusCode: statusCode,
        message: String(parsed.status_message ?? `HTTP ${statusCode}`),
      };
    } catch (err: any) {
      this.logger.warn(
        `Midtrans refund error untuk ${invoiceNo}: ${err?.message ?? 'unknown'}`,
      );
      return {
        attempted: true,
        status: 'PENDING',
        rawStatusCode: null,
        message: err?.message ?? 'Midtrans refund error',
      };
    }
  }

  private requestMidtransJson(
    endpoint: string,
    method: 'GET' | 'POST',
    authHeader: string,
    payload?: Record<string, unknown>,
  ): Promise<{ statusCode: number; rawBody: string }> {
    const serialized = payload ? JSON.stringify(payload) : undefined;
    return new Promise((resolve, reject) => {
      const req = https.request(
        endpoint,
        {
          method,
          family: 4,
          timeout: 15000,
          headers: {
            Accept: 'application/json',
            Authorization: authHeader,
            ...(serialized
              ? {
                  'Content-Type': 'application/json',
                  'Content-Length': Buffer.byteLength(serialized),
                }
              : {}),
          },
        },
        (res) => {
          const chunks: Buffer[] = [];
          res.on('data', (chunk: Buffer) => chunks.push(chunk));
          res.on('end', () => {
            resolve({
              statusCode: res.statusCode ?? 0,
              rawBody: Buffer.concat(chunks).toString('utf8'),
            });
          });
        },
      );
      req.on('timeout', () => {
        req.destroy(new Error('Midtrans request timeout'));
      });
      req.on('error', reject);
      if (serialized) {
        req.write(serialized);
      }
      req.end();
    });
  }
}
