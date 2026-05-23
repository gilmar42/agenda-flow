import {
  Controller,
  Post,
  Get,
  Body,
  UseGuards,
  Query,
  Headers,
  Req,
  UnauthorizedException,
} from '@nestjs/common';
import { WhatsappService, QRCodeResponse } from './whatsapp.service';
import type { WebhookData } from './whatsapp.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { ConfigService } from '@nestjs/config';
import { verifyHmacSha256Signature } from '../../common/security/webhook-signature.util';

@Controller('whatsapp')
export class WhatsappController {
  constructor(
    private whatsappService: WhatsappService,
    private configService: ConfigService,
  ) {}

  @UseGuards(JwtAuthGuard)
  @Get('status')
  async getStatus() {
    return { state: await this.whatsappService.getConnectionStatus() };
  }

  @UseGuards(JwtAuthGuard)
  @Get('qrcode')
  async getQRCode(@Query('number') number?: string): Promise<QRCodeResponse> {
    return this.whatsappService.getQRCode(number);
  }

  @UseGuards(JwtAuthGuard)
  @Post('logout')
  async logout() {
    return this.whatsappService.logout();
  }

  @UseGuards(JwtAuthGuard)
  @Post('instance/create')
  async createInstance(@Body() data: { instanceName: string }) {
    const { instanceName } = data;
    return this.whatsappService.createInstance(instanceName);
  }

  @UseGuards(JwtAuthGuard)
  @Post('message/send')
  async sendMessage(@Body() data: { to: string; text: string }) {
    const { to, text } = data;
    return this.whatsappService.sendMessage(to, text);
  }

  @Post('webhook')
  async handleWebhook(
    @Body() data: WebhookData,
    @Headers('apikey') apiKey?: string,
    @Query('token') token?: string,
    @Headers('x-webhook-signature') webhookSignature?: string,
    @Req() req?: any,
  ): Promise<void> {
    const expectedToken =
      this.configService.get<string>('EVOLUTION_WEBHOOK_TOKEN') ||
      this.configService.get<string>('EVOLUTION_API_TOKEN');

    if (!expectedToken || (apiKey !== expectedToken && token !== expectedToken)) {
      throw new UnauthorizedException('Webhook não autorizado');
    }

    const signatureSecret = this.configService.get<string>(
      'EVOLUTION_WEBHOOK_SECRET',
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

    return this.whatsappService.handleWebhook(data);
  }
}
