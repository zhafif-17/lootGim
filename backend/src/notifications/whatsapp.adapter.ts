import { Injectable, Logger, Optional } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class WhatsAppAdapter {
  private readonly logger = new Logger(WhatsAppAdapter.name);

  constructor(@Optional() private readonly configService?: ConfigService) {}

  normalizePhone(raw?: string | null): string | null {
    if (!raw) return null;
    const digits = raw.replace(/[^\d]/g, '');
    if (digits.length < 8 || digits.length > 16) {
      return null;
    }
    if (digits.startsWith('0')) {
      return `62${digits.slice(1)}`;
    }
    return digits;
  }

  async sendMessage(
    rawPhone: string,
    message: string,
  ): Promise<{ delivered: boolean; mode: 'api' | 'dev-log' }> {
    const phone = this.normalizePhone(rawPhone);
    if (!phone) {
      throw new Error('Nomor WhatsApp penerima tidak valid');
    }

    const apiUrl = this.configService?.get<string>('WA_API_URL')?.trim();
    const apiToken = this.configService?.get<string>('WA_API_TOKEN')?.trim();

    if (!apiUrl) {
      this.logger.log(`[Dev WhatsApp] (${phone}): ${message}`);
      return { delivered: true, mode: 'dev-log' };
    }

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    if (apiToken) {
      headers.Authorization = apiToken.includes(' ')
        ? apiToken
        : `Bearer ${apiToken}`;
    }

    const response = await fetch(apiUrl, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        target: phone,
        to: phone,
        phone,
        message,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text().catch(() => '');
      throw new Error(
        `WhatsApp API gagal (${response.status}): ${errorText || response.statusText}`,
      );
    }

    return { delivered: true, mode: 'api' };
  }
}
