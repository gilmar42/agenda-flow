import { UnauthorizedException } from '@nestjs/common';
import { createHmac } from 'crypto';
import { BillingController } from './billing.controller';

describe('BillingController webhook security', () => {
  function signatureFor(body: Buffer, secret: string): string {
    const hex = createHmac('sha256', secret).update(body).digest('hex');
    return `sha256=${hex}`;
  }

  it('accepts valid token and valid sha256 signature', async () => {
    const mpService = {
      handleWebhook: jest.fn().mockResolvedValue(undefined),
    };
    const configService = {
      get: jest.fn((key: string) => {
        if (key === 'MERCADO_PAGO_WEBHOOK_TOKEN') return 'token-123';
        if (key === 'MERCADO_PAGO_WEBHOOK_SECRET') return 'secret-123';
        return undefined;
      }),
    };

    const controller = new BillingController(
      mpService as any,
      configService as any,
    );

    const payload = { action: 'created', data: { id: 'abc' } };
    const rawBody = Buffer.from(JSON.stringify(payload), 'utf8');
    const signature = signatureFor(rawBody, 'secret-123');

    await controller.handleWebhook(payload, 'token-123', signature, { rawBody });
    expect(mpService.handleWebhook).toHaveBeenCalledTimes(1);
  });

  it('rejects invalid signature format', async () => {
    const mpService = {
      handleWebhook: jest.fn().mockResolvedValue(undefined),
    };
    const configService = {
      get: jest.fn((key: string) => {
        if (key === 'MERCADO_PAGO_WEBHOOK_TOKEN') return 'token-123';
        if (key === 'MERCADO_PAGO_WEBHOOK_SECRET') return 'secret-123';
        return undefined;
      }),
    };

    const controller = new BillingController(
      mpService as any,
      configService as any,
    );

    const payload = { action: 'created', data: { id: 'abc' } };
    const rawBody = Buffer.from(JSON.stringify(payload), 'utf8');

    await expect(
      controller.handleWebhook(payload, 'token-123', 'invalid-signature', {
        rawBody,
      }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });
});

