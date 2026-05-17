import { Controller, Post, Body, HttpCode, HttpStatus, UseGuards, Req, Get } from '@nestjs/common';
import { MercadoPagoService } from './mercadopago.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PlanType } from '@prisma/client';

@Controller('billing')
export class BillingController {
  constructor(private readonly mpService: MercadoPagoService) {}

  @UseGuards(JwtAuthGuard)
  @Post('checkout')
  async createCheckout(@Req() req: any, @Body('planType') planType: PlanType) {
    const workspaceId = req.user.workspaceId;
    const checkoutUrl = await this.mpService.createSubscription(
      workspaceId,
      planType,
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
  async handleWebhook(@Body() data: any) {
    await this.mpService.handleWebhook(data);
    return { status: 'received' };
  }
}
