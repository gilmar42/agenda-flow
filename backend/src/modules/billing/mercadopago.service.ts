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

@Injectable()
export class MercadoPagoService {
  private readonly client: MercadoPagoConfig;
  private readonly logger = new Logger(MercadoPagoService.name);
  private readonly sandboxBypass: boolean;

  constructor(
    private configService: ConfigService,
    private prisma: PrismaService,
  ) {
    const accessToken = this.configService.get<string>(
      'MERCADO_PAGO_ACCESS_TOKEN',
    );
    const appUrl = this.configService.get<string>('APP_URL');
    if (!accessToken || !appUrl) {
      throw new Error(
        'Configuração obrigatória ausente para Billing: MERCADO_PAGO_ACCESS_TOKEN e APP_URL.',
      );
    }
    this.client = new MercadoPagoConfig({
      accessToken,
    });
    this.sandboxBypass =
      this.configService.get<string>('MERCADO_PAGO_SANDBOX_BYPASS') === 'true';
  }

  async createSubscription(
    workspaceId: string,
    planType: PlanType,
    payerEmail: string,
  ): Promise<string> {
    const preApproval = new PreApproval(this.client);

    const isAnnualPlan = planType === PlanType.ANNUAL;
    const amount = isAnnualPlan ? 550 : 50;
    const frequency = isAnnualPlan ? 12 : 1;
    const frequencyType = 'months';

    if (this.sandboxBypass) {
      this.logger.warn('Modo sandbox do Mercado Pago ativo: checkout simulado.');
      await this.prisma.subscription.upsert({
        where: { workspaceId },
        update: {
          externalId: `sandbox-${workspaceId}`,
          planType,
          status: SubscriptionStatus.TRIAL,
          trialEndsAt: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
        },
        create: {
          workspaceId,
          externalId: `sandbox-${workspaceId}`,
          planType,
          status: SubscriptionStatus.TRIAL,
          trialEndsAt: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
        },
      });
      return `${this.configService.get<string>('APP_URL')}/dashboard/planos?sandbox=1`;
    }

    try {
      const response = await preApproval.create({
        body: {
          back_url: `${this.configService.get<string>('APP_URL')}/dashboard/planos?checkout=success`,
          reason: `Agenda Inteligente - Plano ${isAnnualPlan ? 'Anual' : 'Mensal'}`,
          auto_recurring: {
            frequency,
            frequency_type: frequencyType,
            transaction_amount: amount,
            currency_id: 'BRL',
            free_trial: {
              frequency: 5,
              frequency_type: 'days',
            },
          } as any,
          payer_email: payerEmail,
          status: 'pending',
        },
      });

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
          externalId: response.id!,
          planType,
          status: SubscriptionStatus.TRIAL,
          trialEndsAt: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
        },
      });

      return response.init_point!;
    } catch (error: any) {
      const status = error?.status ?? error?.cause?.status;
      const message =
        (error?.message as string) || 'Falha desconhecida no Mercado Pago.';
      this.logger.error(
        `Erro ao criar assinatura no Mercado Pago: ${message}`,
      );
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

  async handleWebhook(data: any): Promise<void> {
    const { action, data: eventData } = data;

    if (action === 'created' || action === 'updated') {
      const preApproval = new PreApproval(this.client);
      const subscription = await preApproval.get({ id: eventData.id });

      if (subscription.status === 'authorized') {
        await this.prisma.subscription.update({
          where: { externalId: subscription.id },
          data: { status: SubscriptionStatus.ACTIVE },
        });
        this.logger.log(`Assinatura ${subscription.id as string} ativada.`);
      }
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

      this.logger.log(`Assinatura ${subscription.externalId} cancelada para o workspace ${workspaceId}.`);
      return true;
    } catch (error: any) {
      this.logger.error(`Erro ao cancelar assinatura: ${error.message as string}`);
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
