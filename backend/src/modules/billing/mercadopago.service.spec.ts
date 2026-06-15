import { PlanType, SubscriptionStatus } from '@prisma/client';
import { MercadoPagoService } from './mercadopago.service';

const mockPreApprovalCreate = jest.fn();
const mockPreApprovalGet = jest.fn();

jest.mock('mercadopago', () => ({
  MercadoPagoConfig: jest.fn().mockImplementation((config) => config),
  PreApproval: jest.fn().mockImplementation(() => ({
    create: mockPreApprovalCreate,
    get: mockPreApprovalGet,
  })),
}));

describe('MercadoPagoService', () => {
  const configService = {
    get: jest.fn((key: string) => {
      const values: Record<string, string> = {
        MERCADO_PAGO_ACCESS_TOKEN: 'access-token',
        APP_URL: 'https://agenda-flow.online',
        BACKEND_URL: 'https://agenda-flow.online/api',
        MERCADO_PAGO_WEBHOOK_TOKEN: 'webhook-token-123',
        MERCADO_PAGO_SANDBOX_BYPASS: 'false',
      };
      return values[key];
    }),
  };

  const prisma = {
    subscription: {
      upsert: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
      updateMany: jest.fn(),
    },
  };

  beforeEach(() => {
    jest.clearAllMocks();
    mockPreApprovalCreate.mockResolvedValue({
      id: 'preapproval-123',
      init_point: 'https://mercadopago.test/checkout',
    });
    mockPreApprovalGet.mockResolvedValue({
      id: 'preapproval-123',
      status: 'authorized',
    });
    prisma.subscription.updateMany.mockResolvedValue({ count: 1 });
  });

  it('creates monthly subscriptions with a monthly recurring amount', async () => {
    const service = new MercadoPagoService(configService as any, prisma as any);

    await service.createSubscription(
      'workspace-1',
      PlanType.MONTHLY,
      'payer@example.com',
    );

    expect(mockPreApprovalCreate).toHaveBeenCalledWith({
      body: expect.objectContaining({
        back_url:
          'https://agenda-flow.online/dashboard/planos?checkout=success',
        notification_url:
          'https://agenda-flow.online/api/billing/webhook?token=webhook-token-123',
        reason: 'Agenda Inteligente - Plano Mensal',
        auto_recurring: expect.objectContaining({
          frequency: 1,
          frequency_type: 'months',
          transaction_amount: 50,
          currency_id: 'BRL',
        }),
      }),
    });
  });

  it('creates annual subscriptions with a 12-month recurring amount', async () => {
    const service = new MercadoPagoService(configService as any, prisma as any);

    await service.createSubscription(
      'workspace-1',
      PlanType.ANNUAL,
      'payer@example.com',
    );

    expect(mockPreApprovalCreate).toHaveBeenCalledWith({
      body: expect.objectContaining({
        reason: 'Agenda Inteligente - Plano Anual',
        auto_recurring: expect.objectContaining({
          frequency: 12,
          frequency_type: 'months',
          transaction_amount: 550,
          currency_id: 'BRL',
        }),
      }),
    });
    expect(prisma.subscription.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        update: expect.objectContaining({
          status: SubscriptionStatus.TRIAL,
          planType: PlanType.ANNUAL,
        }),
      }),
    );
  });

  it('creates local trial subscription when sandbox bypass is enabled', async () => {
    const sandboxConfigService = {
      get: jest.fn((key: string) => {
        const values: Record<string, string> = {
          MERCADO_PAGO_ACCESS_TOKEN: 'your_mercado_pago_token',
          APP_URL: 'http://localhost:3000',
          MERCADO_PAGO_SANDBOX_BYPASS: 'true',
        };
        return values[key];
      }),
    };
    const service = new MercadoPagoService(
      sandboxConfigService as any,
      prisma as any,
    );

    const url = await service.createSubscription(
      'workspace-1',
      PlanType.MONTHLY,
      'payer@example.com',
    );

    expect(mockPreApprovalCreate).not.toHaveBeenCalled();
    expect(prisma.subscription.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        update: expect.objectContaining({
          externalId: expect.stringContaining('sandbox-workspace-1-'),
          status: SubscriptionStatus.TRIAL,
        }),
      }),
    );
    expect(url).toBe('http://localhost:3000/dashboard/planos?checkout=sandbox');
  });

  it('rejects placeholder access token when sandbox bypass is disabled', () => {
    const invalidConfigService = {
      get: jest.fn((key: string) => {
        const values: Record<string, string> = {
          MERCADO_PAGO_ACCESS_TOKEN: 'your_mercado_pago_token',
          APP_URL: 'https://agenda-flow.online',
          MERCADO_PAGO_SANDBOX_BYPASS: 'false',
        };
        return values[key];
      }),
    };

    expect(
      () => new MercadoPagoService(invalidConfigService as any, prisma as any),
    ).toThrow('MERCADO_PAGO_ACCESS_TOKEN válido');
  });

  it('rejects invalid plan types before creating a preapproval', async () => {
    const service = new MercadoPagoService(configService as any, prisma as any);

    await expect(
      service.createSubscription(
        'workspace-1',
        'INVALID' as PlanType,
        'payer@example.com',
      ),
    ).rejects.toThrow('Plano inválido');
    expect(mockPreApprovalCreate).not.toHaveBeenCalled();
  });

  it('activates subscription from Mercado Pago subscription_preapproval webhook', async () => {
    const service = new MercadoPagoService(configService as any, prisma as any);

    await service.handleWebhook({
      action: 'subscription_preapproval.updated',
      type: 'subscription_preapproval',
      data: { id: 'preapproval-123' },
    });

    expect(mockPreApprovalGet).toHaveBeenCalledWith({ id: 'preapproval-123' });
    expect(prisma.subscription.updateMany).toHaveBeenCalledWith({
      where: { externalId: 'preapproval-123' },
      data: { status: SubscriptionStatus.ACTIVE },
    });
  });

  it('rejects sandbox bypass in production', () => {
    const productionConfigService = {
      get: jest.fn((key: string) => {
        const values: Record<string, string> = {
          NODE_ENV: 'production',
          MERCADO_PAGO_ACCESS_TOKEN: 'APP_USR-prod-token',
          APP_URL: 'https://agenda-flow.online',
          BACKEND_URL: 'https://agenda-flow.online/api',
          MERCADO_PAGO_WEBHOOK_TOKEN: 'webhook-token-123',
          MERCADO_PAGO_WEBHOOK_SECRET: 'webhook-secret-123',
          MERCADO_PAGO_SANDBOX_BYPASS: 'true',
        };
        return values[key];
      }),
    };

    expect(
      () =>
        new MercadoPagoService(productionConfigService as any, prisma as any),
    ).toThrow('MERCADO_PAGO_SANDBOX_BYPASS deve ser false');
  });

  it('rejects test credentials in production', () => {
    const productionConfigService = {
      get: jest.fn((key: string) => {
        const values: Record<string, string> = {
          NODE_ENV: 'production',
          MERCADO_PAGO_ACCESS_TOKEN: 'TEST-prod-token',
          APP_URL: 'https://agenda-flow.online',
          BACKEND_URL: 'https://agenda-flow.online/api',
          MERCADO_PAGO_WEBHOOK_TOKEN: 'webhook-token-123',
          MERCADO_PAGO_WEBHOOK_SECRET: 'webhook-secret-123',
          MERCADO_PAGO_SANDBOX_BYPASS: 'false',
        };
        return values[key];
      }),
    };

    expect(
      () =>
        new MercadoPagoService(productionConfigService as any, prisma as any),
    ).toThrow('credencial produtiva APP_USR');
  });

  it('rejects unsigned webhook configuration in production', () => {
    const productionConfigService = {
      get: jest.fn((key: string) => {
        const values: Record<string, string> = {
          NODE_ENV: 'production',
          MERCADO_PAGO_ACCESS_TOKEN: 'APP_USR-prod-token',
          APP_URL: 'https://agenda-flow.online',
          BACKEND_URL: 'https://agenda-flow.online/api',
          MERCADO_PAGO_WEBHOOK_TOKEN: 'webhook-token-123',
          MERCADO_PAGO_SANDBOX_BYPASS: 'false',
        };
        return values[key];
      }),
    };

    expect(
      () =>
        new MercadoPagoService(productionConfigService as any, prisma as any),
    ).toThrow('MERCADO_PAGO_WEBHOOK_SECRET é obrigatório');
  });
});
