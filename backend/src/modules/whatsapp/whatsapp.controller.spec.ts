import { UnauthorizedException } from '@nestjs/common';
import { createHmac } from 'crypto';
import { WhatsappController } from './whatsapp.controller';

describe('WhatsappController webhook security', () => {
  function signatureFor(body: Buffer, secret: string): string {
    const hex = createHmac('sha256', secret).update(body).digest('hex');
    return `sha256=${hex}`;
  }

  it('accepts valid apikey and valid sha256 signature', async () => {
    const whatsappService = {
      handleWebhook: jest.fn().mockResolvedValue(undefined),
    };
    const configService = {
      get: jest.fn((key: string) => {
        if (key === 'EVOLUTION_WEBHOOK_TOKEN') return 'token-abc';
        if (key === 'EVOLUTION_WEBHOOK_SECRET') return 'secret-abc';
        return undefined;
      }),
    };

    const controller = new WhatsappController(
      whatsappService as any,
      configService as any,
    );

    const payload = {
      event: 'MESSAGES_UPSERT',
      data: { key: { remoteJid: '5511999@s.whatsapp.net', fromMe: false, id: '1' } },
    } as any;

    const rawBody = Buffer.from(JSON.stringify(payload), 'utf8');
    const signature = signatureFor(rawBody, 'secret-abc');

    await controller.handleWebhook(payload, 'token-abc', undefined, signature, {
      rawBody,
    });
    expect(whatsappService.handleWebhook).toHaveBeenCalledTimes(1);
  });

  it('rejects wrong token', async () => {
    const whatsappService = {
      handleWebhook: jest.fn().mockResolvedValue(undefined),
    };
    const configService = {
      get: jest.fn((key: string) => {
        if (key === 'EVOLUTION_WEBHOOK_TOKEN') return 'token-abc';
        if (key === 'EVOLUTION_WEBHOOK_SECRET') return undefined;
        return undefined;
      }),
    };

    const controller = new WhatsappController(
      whatsappService as any,
      configService as any,
    );
    const payload = {
      event: 'MESSAGES_UPSERT',
      data: { key: { remoteJid: '5511999@s.whatsapp.net', fromMe: false, id: '1' } },
    } as any;

    await expect(
      controller.handleWebhook(payload, 'wrong-token', undefined, undefined, {}),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });
});

