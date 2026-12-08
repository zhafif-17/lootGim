export const ORDERS_ESCROW_QUEUE = 'orders-escrow';
export const JOB_DELIVER_ORDER = 'deliver-order';
export const JOB_AUTO_RELEASE = 'auto-release';

export function parseRedisConnectionOptions(redisUrl?: string) {
  try {
    const parsed = new URL(redisUrl || 'redis://localhost:6379');
    const db =
      parsed.pathname && parsed.pathname.length > 1
        ? Number(parsed.pathname.slice(1))
        : undefined;
    return {
      host: parsed.hostname || 'localhost',
      port: parsed.port ? Number(parsed.port) : 6379,
      ...(parsed.username ? { username: decodeURIComponent(parsed.username) } : {}),
      ...(parsed.password ? { password: decodeURIComponent(parsed.password) } : {}),
      ...(db !== undefined && !Number.isNaN(db) ? { db } : {}),
      maxRetriesPerRequest: null as null,
    };
  } catch {
    return {
      host: 'localhost',
      port: 6379,
      maxRetriesPerRequest: null as null,
    };
  }
}
