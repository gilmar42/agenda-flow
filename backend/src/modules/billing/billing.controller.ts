import {
  Controller,
  Post,
  Body,
  HttpCode,
  HttpStatus,
  UseGuards,
  Req,
  Query,
  Get,
  Headers,
  UnauthorizedException,
} from '@nestjs/common';
import { MercadoPagoService } from './mercadopago.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PlanType } from '@prisma/client';
import { ConfigService } from '@nestjs/config';
import { verifyMercadoPagoSignature } from '../../common/security/webhook-signature.util';

interface RequestWithUser {
  user: {
    workspaceId: string;
    email: string;
  };
}

interface MercadoPagoWebhookBody {
  data?: { id?: string | number };
  action?: string;
  type?: string;
}

interface MercadoPagoWebhookQuery {
  'data.id'?: string;
  data?: { id?: string };
  token?: string;
}

@Controller('billing')
export class BillingController {
  constructor(
    private readonly mpService: MercadoPagoService,
    private readonly configService: ConfigService,
  ) {}

  @UseGuards(JwtAuthGuard)
  @Post('checkout')
  async createCheckout(
    @Req() req: RequestWithUser,
    @Body('planType') planType: PlanType,
  ) {
    const workspaceId = req.user.workspaceId;
    const checkoutUrl = await this.mpService.createSubscription(
      workspaceId,
      planType,
      req.user.email,
    );
    return { url: checkoutUrl };
  }

  @UseGuards(JwtAuthGuard)
  @Get('status')
  async getStatus(@Req() req: RequestWithUser) {
    const workspaceId = req.user.workspaceId;
    // Precisamos buscar a assinatura usando o Prisma ou o serviço.
    // Vamos chamar uma função no serviço.
    const status = await this.mpService.getSubscriptionStatus(workspaceId);
    return { status };
  }

  @UseGuards(JwtAuthGuard)
  @Post('cancel')
  @HttpCode(HttpStatus.OK)
  async cancelSubscription(@Req() req: RequestWithUser) {
    const workspaceId = req.user.workspaceId;
    const result = await this.mpService.cancelSubscription(workspaceId);
    return { success: result, message: 'Assinatura cancelada com sucesso.' };
  }

  @Post('webhook')
  @HttpCode(HttpStatus.OK)
  async handleWebhook(
    @Body() data: MercadoPagoWebhookBody,
    @Headers('x-webhook-token') webhookToken?: string,
    @Headers('x-signature') signature?: string,
    @Headers('x-request-id') requestId?: string,
    @Query() query?: MercadoPagoWebhookQuery,
  ) {
    const queryDataId = query?.['data.id'] || query?.data?.id;
    const queryToken = query?.token;
    const expectedToken = this.configService.get<string>(
      'MERCADO_PAGO_WEBHOOK_TOKEN',
    );
    if (
      expectedToken &&
      webhookToken !== expectedToken &&
      queryToken !== expectedToken
    ) {
      throw new UnauthorizedException('Webhook do Mercado Pago não autorizado');
    }

    const signatureSecret = this.configService.get<string>(
      'MERCADO_PAGO_WEBHOOK_SECRET',
    );
    const isValidSignature = verifyMercadoPagoSignature({
      dataId: (queryDataId || data?.data?.id)?.toString(),
      requestId,
      signature,
      secret: signatureSecret,
    });
    if (!isValidSignature) {
      throw new UnauthorizedException(
        'Assinatura do webhook do Mercado Pago inválida.',
      );
    }

    await this.mpService.handleWebhook(data);
    return { status: 'received' };
  }
}
