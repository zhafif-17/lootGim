import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';

@Injectable()
export class RedisService implements OnModuleDestroy {
  private readonly logger = new Logger(RedisService.name);
  private readonly client: Redis | null;
  private warnedUnavailable = false;

  constructor(private readonly configService: ConfigService) {
    const url =
      this.configService.get<string>('REDIS_URL') || 'redis://localhost:6379';

    try {
      this.client = new Redis(url, {
        lazyConnect: true,
        maxRetriesPerRequest: 1,
        enableReadyCheck: false,
        connectTimeout: 1500,
        retryStrategy: (times) => {
          if (times > 2) return null;
          return Math.min(times * 200, 1000);
        },
      });

      this.client.on('error', (err) => {
        if (!this.warnedUnavailable) {
          this.logger.warn(
            `Redis tidak tersedia (${err.message}). Berjalan tanpa cache Redis.`,
          );
          this.warnedUnavailable = true;
        }
      });
    } catch {
      this.client = null;
    }
  }

  private async ensureConnected(): Promise<boolean> {
    if (!this.client) return false;
    if (this.client.status === 'ready') return true;
    if (this.client.status === 'end') return false;

    try {
      if (this.client.status === 'wait') {
        await this.client.connect();
      }
      return (this.client.status as string) === 'ready';
    } catch {
      return false;
    }
  }

  async getJson<T>(key: string): Promise<T | null> {
    try {
      if (!(await this.ensureConnected()) || !this.client) return null;
      const raw = await this.client.get(key);
      if (!raw) return null;
      return JSON.parse(raw) as T;
    } catch {
      return null;
    }
  }

  async setJson(
    key: string,
    value: unknown,
    ttlSeconds: number,
  ): Promise<void> {
    try {
      if (!(await this.ensureConnected()) || !this.client) return;
      await this.client.set(key, JSON.stringify(value), 'EX', ttlSeconds);
    } catch {
      // Graceful fallback when Redis is unreachable
    }
  }

  async delByPattern(pattern: string): Promise<void> {
    try {
      if (!(await this.ensureConnected()) || !this.client) return;
      let cursor = '0';
      do {
        const [nextCursor, keys] = await this.client.scan(
          cursor,
          'MATCH',
          pattern,
          'COUNT',
          100,
        );
        cursor = nextCursor;
        if (keys.length > 0) {
          await this.client.del(...keys);
        }
      } while (cursor !== '0');
    } catch {
      // Graceful fallback when Redis is unreachable
    }
  }

  async isReady(): Promise<boolean> {
    return this.ensureConnected();
  }

  async onModuleDestroy(): Promise<void> {
    if (this.client && this.client.status !== 'end') {
      try {
        await this.client.quit();
      } catch {
        this.client.disconnect();
      }
    }
  }
}
