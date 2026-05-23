import {
  Controller,
  Post,
  Body,
  HttpCode,
  HttpStatus,
  UseGuards,
  Req,
  Get,
  Headers,
  UnauthorizedException,
} from '@nestjs/common';
import { MercadoPagoService } from './mercadopago.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PlanType } from '@prisma/client';
import { ConfigService } from '@nestjs/config';
import { verifyHmacSha256Signature } from '../../common/security/webhook-signature.util';

@Controller('billing')
export class BillingController {
  constructor(
    private readonly mpService: MercadoPagoService,
    private readonly configService: ConfigService,
  ) {}

  @UseGuards(JwtAuthGuard)
  @Post('checkout')
  async createCheckout(@Req() req: any, @Body('planType') planType: PlanType) {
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
  async getStatus(@Req() req: any) {
    const workspaceId = req.user.workspaceId;
    // Precisamos buscar a assinatura usando o Prisma ou o serviço.
    // Vamos chamar uma função no serviço.
    const status = await this.mpService.getSubscriptionStatus(workspaceId);
    return { status };
  }

  @UseGuards(JwtAuthGuard)
  @Post('cancel')
  @HttpCode(HttpStatus.OK)
  async cancelSubscription(@Req() req: any) {
    const workspaceId = req.user.workspaceId;
    const result = await this.mpService.cancelSubscription(workspaceId);
    return { success: result, message: 'Assinatura cancelada com sucesso.' };
  }

  @Post('webhook')
  @HttpCode(HttpStatus.OK)
  async handleWebhook(
    @Body() data: any,
    @Headers('x-webhook-token') webhookToken?: string,
    @Headers('x-webhook-signature') webhookSignature?: string,
    @Req() req?: any,
  ) {
    const expectedToken = this.configService.get<string>(
      'MERCADO_PAGO_WEBHOOK_TOKEN',
    );
    if (expectedToken && webhookToken !== expectedToken) {
      throw new UnauthorizedException('Webhook do Mercado Pago não autorizado');
    }

    const signatureSecret = this.configService.get<string>(
      'MERCADO_PAGO_WEBHOOK_SECRET',
    );
    const isValidSignature = verifyHmacSha256Signature(
      req?.rawBody,
      webhookSignature,
      signatureSecret,
    );
    if (!isValidSignature) {
      throw new UnauthorizedException(
        'Assinatura do webhook inválida. Use o formato sha256=<hash>.',
      );
    }

    await this.mpService.handleWebhook(data);
    return { status: 'received' };
  }
}
