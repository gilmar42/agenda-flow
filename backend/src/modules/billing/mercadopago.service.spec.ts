import { PlanType, SubscriptionStatus } from '@prisma/client';
import { MercadoPagoService } from './mercadopago.service';

const mockPreApprovalCreate = jest.fn();

jest.mock('mercadopago', () => ({
  MercadoPagoConfig: jest.fn().mockImplementation((config) => config),
  PreApproval: jest.fn().mockImplementation(() => ({
    create: mockPreApprovalCreate,
  })),
}));

describe('MercadoPagoService', () => {
  const configService = {
    get: jest.fn((key: string) => {
      const values: Record<string, string> = {
        MERCADO_PAGO_ACCESS_TOKEN: 'access-token',
        APP_URL: 'https://agenda-flow.online',
        MERCADO_PAGO_SANDBOX_BYPASS: 'false',
      };
      return values[key];
    }),
  };

  const prisma = {
    subscription: {
      upsert: jest.fn(),
    },
  };

  beforeEach(() => {
    jest.clearAllMocks();
    mockPreApprovalCreate.mockResolvedValue({
      id: 'preapproval-123',
      init_point: 'https://mercadopago.test/checkout',
    });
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
});
