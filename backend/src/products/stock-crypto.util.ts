import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'crypto';

const ENCRYPTED_PREFIX = 'enc:v1:';
const IV_LENGTH = 12;

function resolveEncryptionKey(rawKey?: string): Buffer {
  const secret =
    rawKey?.trim() ||
    process.env.STOCK_ENCRYPTION_KEY?.trim() ||
    'dev-lootgim-stock-encryption-key-fallback';

  try {
    const decoded = Buffer.from(secret, 'base64');
    if (decoded.length === 32) {
      return decoded;
    }
  } catch {
    // Fall through to SHA-256 key derivation
  }

  return createHash('sha256').update(secret).digest();
}

export function encryptStockCode(plainCode: string, rawKey?: string): string {
  const key = resolveEncryptionKey(rawKey);
  const iv = randomBytes(IV_LENGTH);
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([
    cipher.update(plainCode, 'utf8'),
    cipher.final(),
  ]);
  const authTag = cipher.getAuthTag();

  return `${ENCRYPTED_PREFIX}${iv.toString('base64')}:${authTag.toString('base64')}:${encrypted.toString('base64')}`;
}

export function decryptStockCode(storedValue: string, rawKey?: string): string {
  if (!storedValue.startsWith(ENCRYPTED_PREFIX)) {
    return storedValue;
  }

  const payload = storedValue.slice(ENCRYPTED_PREFIX.length);
  const parts = payload.split(':');
  if (parts.length !== 3) {
    throw new Error('Format enkripsi kode stok tidak valid');
  }

  const [ivB64, tagB64, cipherB64] = parts;
  const key = resolveEncryptionKey(rawKey);
  const iv = Buffer.from(ivB64, 'base64');
  const authTag = Buffer.from(tagB64, 'base64');
  const encrypted = Buffer.from(cipherB64, 'base64');

  const decipher = createDecipheriv('aes-256-gcm', key, iv);
  decipher.setAuthTag(authTag);

  return Buffer.concat([
    decipher.update(encrypted),
    decipher.final(),
  ]).toString('utf8');
}

export function maskStockCode(plainCode: string): string {
  const trimmed = plainCode.trim();
  if (trimmed.length <= 4) {
    return '*'.repeat(trimmed.length);
  }
  return `${trimmed.slice(0, 2)}${'*'.repeat(Math.min(8, Math.max(2, trimmed.length - 4)))}${trimmed.slice(-2)}`;
}
