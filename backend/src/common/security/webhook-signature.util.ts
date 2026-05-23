import { createHmac, timingSafeEqual } from 'crypto';

const SIGNATURE_PREFIX = 'sha256=';

export function verifyHmacSha256Signature(
  rawBody: Buffer | undefined,
  headerSignature: string | undefined,
  secret: string | undefined,
): boolean {
  if (!secret) return true;
  if (!rawBody || !headerSignature) return false;
  if (!headerSignature.startsWith(SIGNATURE_PREFIX)) return false;

  const providedHex = headerSignature.slice(SIGNATURE_PREFIX.length).trim();
  if (!/^[a-fA-F0-9]{64}$/.test(providedHex)) return false;

  const expectedHex = createHmac('sha256', secret).update(rawBody).digest('hex');
  const expected = Buffer.from(expectedHex, 'hex');
  const provided = Buffer.from(providedHex, 'hex');

  if (expected.length !== provided.length) return false;

  return timingSafeEqual(expected, provided);
}

