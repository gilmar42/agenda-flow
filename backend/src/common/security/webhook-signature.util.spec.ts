import { createHmac } from 'crypto';
import {
  verifyHmacSha256Signature,
  verifyMercadoPagoSignature,
} from './webhook-signature.util';

describe('verifyHmacSha256Signature', () => {
  const secret = 'test-secret';
  const rawBody = Buffer.from(JSON.stringify({ ok: true }), 'utf8');

  function sign(body: Buffer, key: string): string {
    const hex = createHmac('sha256', key).update(body).digest('hex');
    return `sha256=${hex}`;
  }

  it('accepts valid signature in sha256=<hash> format', () => {
    const signature = sign(rawBody, secret);
    expect(verifyHmacSha256Signature(rawBody, signature, secret)).toBe(true);
  });

  it('rejects when prefix is missing', () => {
    const hex = createHmac('sha256', secret).update(rawBody).digest('hex');
    expect(verifyHmacSha256Signature(rawBody, hex, secret)).toBe(false);
  });

  it('rejects invalid hex payload', () => {
    expect(
      verifyHmacSha256Signature(rawBody, 'sha256=xyz-not-hex', secret),
    ).toBe(false);
  });

  it('rejects wrong signature', () => {
    const wrong = sign(rawBody, 'other-secret');
    expect(verifyHmacSha256Signature(rawBody, wrong, secret)).toBe(false);
  });

  it('rejects when rawBody is missing and secret is configured', () => {
    const signature = sign(rawBody, secret);
    expect(
      verifyHmacSha256Signature(undefined, signature, secret),
    ).toBe(false);
  });

  it('returns true when secret is not configured', () => {
    expect(
      verifyHmacSha256Signature(rawBody, undefined, undefined),
    ).toBe(true);
  });
});

describe('verifyMercadoPagoSignature', () => {
  const secret = 'test-secret';
  const dataId = 'PREAPPROVAL123';
  const requestId = 'request-123';
  const timestamp = '1742505638683';

  function sign(key: string): string {
    const manifest = `id:${dataId.toLowerCase()};request-id:${requestId};ts:${timestamp};`;
    const hex = createHmac('sha256', key).update(manifest).digest('hex');
    return `ts=${timestamp},v1=${hex}`;
  }

  it('accepts valid Mercado Pago x-signature format', () => {
    expect(
      verifyMercadoPagoSignature({
        dataId,
        requestId,
        signature: sign(secret),
        secret,
      }),
    ).toBe(true);
  });

  it('rejects wrong Mercado Pago signature', () => {
    expect(
      verifyMercadoPagoSignature({
        dataId,
        requestId,
        signature: sign('other-secret'),
        secret,
      }),
    ).toBe(false);
  });

  it('rejects when Mercado Pago request id is missing', () => {
    expect(
      verifyMercadoPagoSignature({
        dataId,
        requestId: undefined,
        signature: sign(secret),
        secret,
      }),
    ).toBe(false);
  });
});
