import {
  BadRequestException,
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { MercadoPagoConfig, PreApproval } from 'mercadopago';
import { PrismaService } from '../../prisma/prisma.service';
import { PlanType, SubscriptionStatus } from '@prisma/client';

interface MercadoPagoPreApprovalResponse {
  id?: string;
  init_point?: string;
  status?: string;
}

interface MercadoPagoWebhookPayload {
  action?: string;
  type?: string;
  data?: {
    id?: string;
  };
}

@Injectable()
export class MercadoPagoService {
  private readonly client: MercadoPagoConfig;
  private readonly logger = new Logger(MercadoPagoService.name);
  private readonly accessToken: string;
  private readonly appUrl: string;
  private readonly backendUrl: string;
  private readonly webhookToken?: string;
  private readonly sandboxBypass: boolean;
  private readonly isProduction: boolean;

  constructor(
    private configService: ConfigService,
    private prisma: PrismaService,
  ) {
    const accessToken = this.configService.get<string>(
      'MERCADO_PAGO_ACCESS_TOKEN',
    );
    const appUrl = this.configService.get<string>('APP_URL');
    const backendUrl = this.configService.get<string>('BACKEND_URL');
    this.webhookToken = this.configService.get<string>(
      'MERCADO_PAGO_WEBHOOK_TOKEN',
    );
    const webhookSecret = this.configService.get<string>(
      'MERCADO_PAGO_WEBHOOK_SECRET',
    );
    this.isProduction =
      this.configService.get<string>('NODE_ENV') === 'production';
    this.sandboxBypass =
      this.configService.get<string>('MERCADO_PAGO_SANDBOX_BYPASS') === 'true';

    if (!appUrl) {
      throw new Error(
        'Configuração obrigatória ausente para Billing: APP_URL.',
      );
    }
    this.appUrl = appUrl;
    this.backendUrl = backendUrl || `${appUrl}/api`;
    this.accessToken = accessToken || '';

    if (this.isProduction) {
      this.validateProductionConfig({
        appUrl: this.appUrl,
        backendUrl: this.backendUrl,
        accessToken: this.accessToken,
        webhookToken: this.webhookToken,
        webhookSecret,
      });
    }

    if (!this.sandboxBypass && this.isInvalidAccessToken(this.accessToken)) {
      throw new Error(
        'Configuração obrigatória ausente para Billing: MERCADO_PAGO_ACCESS_TOKEN válido.',
      );
    }

    this.client = new MercadoPagoConfig({
      accessToken: this.accessToken,
    });
  }

  private isInvalidAccessToken(accessToken: string): boolean {
    const token = accessToken.trim();
    return (
      !token ||
      token.includes('your_mercado_pago') ||
      token === 'TEST-your_mercado_pago_access_token'
    );
  }

  private validateProductionConfig({
    appUrl,
    backendUrl,
    accessToken,
    webhookToken,
    webhookSecret,
  }: {
    appUrl: string;
    backendUrl: string;
    accessToken: string;
    webhookToken?: string;
    webhookSecret?: string;
  }) {
    if (this.sandboxBypass) {
      throw new Error(
        'MERCADO_PAGO_SANDBOX_BYPASS deve ser false em produção.',
      );
    }

    if (!accessToken.trim().startsWith('APP_USR-')) {
      throw new Error(
        'MERCADO_PAGO_ACCESS_TOKEN deve ser uma credencial produtiva APP_USR em produção.',
      );
    }

    if (!webhookToken?.trim()) {
      throw new Error('MERCADO_PAGO_WEBHOOK_TOKEN é obrigatório em produção.');
    }

    if (!webhookSecret?.trim()) {
      throw new Error('MERCADO_PAGO_WEBHOOK_SECRET é obrigatório em produção.');
    }

    for (const [name, value] of [
      ['APP_URL', appUrl],
      ['BACKEND_URL', backendUrl],
    ] as const) {
      const url = new URL(value);
      if (url.protocol !== 'https:') {
        throw new Error(`${name} deve usar HTTPS em produção.`);
      }
    }
  }

  async createSubscription(
    workspaceId: string,
    planType: PlanType,
    payerEmail: string,
  ): Promise<string> {
    if (![PlanType.MONTHLY, PlanType.ANNUAL].includes(planType)) {
      throw new BadRequestException('Plano inválido para assinatura.');
    }

    if (this.sandboxBypass) {
      return this.createSandboxSubscription(workspaceId, planType, payerEmail);
    }

    if (this.isInvalidAccessToken(this.accessToken)) {
      throw new ServiceUnavailableException(
        'Mercado Pago não autenticado. Configure MERCADO_PAGO_ACCESS_TOKEN com uma credencial válida.',
      );
    }

    const preApproval = new PreApproval(this.client);

    const isAnnualPlan = planType === PlanType.ANNUAL;
    const amount = isAnnualPlan ? 550 : 50;
    const frequency = isAnnualPlan ? 12 : 1;
    const frequencyType = 'months';
    const notificationUrl = new URL(`${this.backendUrl}/billing/webhook`);
    if (this.webhookToken) {
      notificationUrl.searchParams.set('token', this.webhookToken);
    }

    try {
      const checkoutPayload = {
        back_url: `${this.appUrl}/dashboard/planos?checkout=success`,
        notification_url: notificationUrl.toString(),
        reason: `Agenda Inteligente - Plano ${isAnnualPlan ? 'Anual' : 'Mensal'}`,
        external_reference: workspaceId,
        auto_recurring: {
          frequency,
          frequency_type: frequencyType,
          transaction_amount: amount,
          currency_id: 'BRL',
          free_trial: {
            frequency: 5,
            frequency_type: 'days',
          },
        },
        payer_email: payerEmail,
        status: 'pending',
      };

      const response = (await preApproval.create({
        // The SDK type lags behind the API and does not include free_trial.
        body: {
          ...(checkoutPayload as Record<string, unknown>),
        },
      })) as MercadoPagoPreApprovalResponse;

      if (!response.id || !response.init_point) {
        throw new BadRequestException(
          'Mercado Pago não retornou os dados do checkout.',
        );
      }

      await this.prisma.subscription.upsert({
        where: { workspaceId },
        update: {
          externalId: response.id,
          planType,
          status: SubscriptionStatus.TRIAL,
          trialEndsAt: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
        },
        create: {
          workspaceId,
          externalId: response.id,
          planType,
          status: SubscriptionStatus.TRIAL,
          trialEndsAt: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
        },
      });

      return response.init_point;
    } catch (error: unknown) {
      const { status, message } = this.extractMercadoPagoError(error);
      this.logger.error(`Erro ao criar assinatura no Mercado Pago: ${message}`);
      if (status === 401 || status === 403) {
        throw new ServiceUnavailableException(
          'Integração Mercado Pago não autorizada. Verifique o token de acesso.',
        );
      }
      throw new BadRequestException(
        `Não foi possível iniciar o checkout no Mercado Pago: ${message}`,
      );
    }
  }

  private extractMercadoPagoError(error: unknown) {
    if (!error || typeof error !== 'object') {
      return {
        status: undefined,
        message: 'Falha desconhecida no Mercado Pago.',
      };
    }

    const payload = error as {
      status?: unknown;
      cause?: { status?: unknown };
      message?: unknown;
    };
    const status =
      typeof payload.status === 'number'
        ? payload.status
        : typeof payload.cause?.status === 'number'
          ? payload.cause.status
          : undefined;
    const message =
      typeof payload.message === 'string'
        ? payload.message
        : 'Falha desconhecida no Mercado Pago.';

    return { status, message };
  }

  private async createSandboxSubscription(
    workspaceId: string,
    planType: PlanType,
    payerEmail: string,
  ): Promise<string> {
    const externalId = `sandbox-${workspaceId}-${Date.now()}`;
    await this.prisma.subscription.upsert({
      where: { workspaceId },
      update: {
        externalId,
        planType,
        status: SubscriptionStatus.TRIAL,
        trialEndsAt: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
      },
      create: {
        workspaceId,
        externalId,
        planType,
        status: SubscriptionStatus.TRIAL,
        trialEndsAt: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
      },
    });

    this.logger.warn(
      `Mercado Pago sandbox bypass ativo. Checkout simulado para ${payerEmail}.`,
    );
    return `${this.appUrl}/dashboard/planos?checkout=sandbox`;
  }

  async handleWebhook(data: unknown): Promise<void> {
    if (!data || typeof data !== 'object') return;

    const payload = data as MercadoPagoWebhookPayload;
    const { action, type, data: eventData } = payload;
    const isPreapprovalEvent =
      type === 'subscription_preapproval' ||
      action === 'created' ||
      action === 'updated' ||
      action === 'subscription_preapproval.created' ||
      action === 'subscription_preapproval.updated';

    if (isPreapprovalEvent && eventData?.id) {
      try {
        const preApproval = new PreApproval(this.client);
        const subscription = (await preApproval.get({
          id: eventData.id,
        })) as MercadoPagoPreApprovalResponse;
        const status = this.mapMercadoPagoStatus(subscription.status);

        if (status && subscription.id) {
          const result = await this.prisma.subscription.updateMany({
            where: { externalId: subscription.id },
            data: { status },
          });

          if (result.count === 0) {
            this.logger.warn(
              `Webhook Mercado Pago recebido para assinatura desconhecida: ${subscription.id}.`,
            );
            return;
          }

          this.logger.log(
            `Assinatura ${subscription.id} sincronizada como ${status}.`,
          );
        }
      } catch (error) {
        this.logger.error(`Erro ao processar webhook preapproval id ${eventData.id}:`, error);
        // Não lançar erro para que o Mercado Pago receba 200 OK
      }
    }
  }

  private mapMercadoPagoStatus(
    status?: string,
  ): SubscriptionStatus | undefined {
    switch (status) {
      case 'authorized':
        return SubscriptionStatus.ACTIVE;
      case 'pending':
        return SubscriptionStatus.TRIAL;
      case 'paused':
        return SubscriptionStatus.PAST_DUE;
      case 'cancelled':
        return SubscriptionStatus.CANCELLED;
      case 'rejected':
      case 'expired':
        return SubscriptionStatus.EXPIRED;
      default:
        this.logger.warn(`Status Mercado Pago ignorado: ${status || 'vazio'}.`);
        return undefined;
    }
  }

  async cancelSubscription(workspaceId: string): Promise<boolean> {
    try {
      const subscription = await this.prisma.subscription.findUnique({
        where: { workspaceId },
      });

      if (!subscription || !subscription.externalId) {
        throw new Error('Assinatura não encontrada ou sem ID externo.');
      }

      const preApproval = new PreApproval(this.client);
      await preApproval.update({
        id: subscription.externalId,
        body: { status: 'cancelled' },
      });

      await this.prisma.subscription.update({
        where: { workspaceId },
        data: { status: SubscriptionStatus.CANCELLED },
      });

      this.logger.log(
        `Assinatura ${subscription.externalId} cancelada para o workspace ${workspaceId}.`,
      );
      return true;
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : 'Falha desconhecida.';
      this.logger.error(`Erro ao cancelar assinatura: ${message}`);
      throw error;
    }
  }

  async getSubscriptionStatus(workspaceId: string): Promise<string | null> {
    const sub = await this.prisma.subscription.findUnique({
      where: { workspaceId },
      select: { status: true },
    });
    return sub ? sub.status : null;
  }
}
