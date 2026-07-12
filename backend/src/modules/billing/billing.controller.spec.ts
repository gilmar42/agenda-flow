import { UnauthorizedException } from '@nestjs/common';
import { createHmac } from 'crypto';
import { BillingController } from './billing.controller';

describe('BillingController webhook security', () => {
  function signatureFor({
    dataId,
    requestId,
    timestamp,
    secret,
  }: {
    dataId: string;
    requestId: string;
    timestamp: string;
    secret: string;
  }): string {
    const manifest = `id:${dataId.toLowerCase()};request-id:${requestId};ts:${timestamp};`;
    const hex = createHmac('sha256', secret).update(manifest).digest('hex');
    return `ts=${timestamp},v1=${hex}`;
  }

  it('accepts valid query token and valid Mercado Pago signature', async () => {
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
    const requestId = 'request-123';
    const signature = signatureFor({
      dataId: payload.data.id,
      requestId,
      timestamp: '1742505638683',
      secret: 'secret-123',
    });

    await controller.handleWebhook(
      payload,
      undefined,
      signature,
      requestId,
      { 'data.id': payload.data.id, token: 'token-123' },
    );
    expect(mpService.handleWebhook).toHaveBeenCalledTimes(1);
  });

  it('rejects invalid Mercado Pago signature format', async () => {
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

    await expect(
      controller.handleWebhook(
        payload,
        'token-123',
        'invalid-signature',
        'request-123',
        { 'data.id': payload.data.id },
      ),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });
});
