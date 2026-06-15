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

  const expectedHex = createHmac('sha256', secret)
    .update(rawBody)
    .digest('hex');
  const expected = Buffer.from(expectedHex, 'hex');
  const provided = Buffer.from(providedHex, 'hex');

  if (expected.length !== provided.length) return false;

  return timingSafeEqual(expected, provided);
}

export function verifyMercadoPagoSignature({
  dataId,
  requestId,
  signature,
  secret,
}: {
  dataId: string | undefined;
  requestId: string | undefined;
  signature: string | undefined;
  secret: string | undefined;
}): boolean {
  if (!secret) return true;
  if (!dataId || !requestId || !signature) return false;

  const parts = signature
    .split(',')
    .reduce<Record<string, string>>((acc, part) => {
      const [key, value] = part.split('=');
      if (key && value) {
        acc[key.trim()] = value.trim();
      }
      return acc;
    }, {});

  const timestamp = parts.ts;
  const providedHex = parts.v1;
  if (!timestamp || !providedHex || !/^[a-fA-F0-9]{64}$/.test(providedHex)) {
    return false;
  }

  const normalizedDataId = String(dataId).toLowerCase();
  const manifest = `id:${normalizedDataId};request-id:${requestId};ts:${timestamp};`;
  const expectedHex = createHmac('sha256', secret)
    .update(manifest)
    .digest('hex');
  const expected = Buffer.from(expectedHex, 'hex');
  const provided = Buffer.from(providedHex, 'hex');

  if (expected.length !== provided.length) return false;

  return timingSafeEqual(expected, provided);
}
