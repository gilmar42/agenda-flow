import {
  Controller,
  Get,
  Post,
  Body,
  UseGuards,
  Request,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { BASE_TRAINING_PROMPT } from './ai.service';

@Controller('ai')
@UseGuards(JwtAuthGuard)
export class AIController {
  constructor(private prisma: PrismaService) {}

  /** Retorna o texto imutável de treinamento base (somente leitura para o frontend) */
  @Get('agent/base-training')
  getBaseTraining() {
    return { baseTraining: BASE_TRAINING_PROMPT };
  }

  @Get('agent')
  async getAgent(@Request() req: any) {
    const workspaceId = req.user.workspaceId;
    let agent = await this.prisma.aIAgent.findUnique({
      where: { workspaceId },
    });

    if (!agent) {
      // Cria um agente padrão se não existir
      agent = await this.prisma.aIAgent.create({
        data: {
          name: 'Assistente Padrão',
          instructions: 'Prompt base de treinamento da clínica.',
          customInstructions: '',
          workspaceId,
        },
      });
    }

    return agent;
  }

  @Post('agent')
  async updateAgent(
    @Request() req: any,
    @Body()
    body: {
      name: string;
      instructions?: string;
      customInstructions?: string;
      isActive: boolean;
    },
  ) {
    const workspaceId = req.user.workspaceId;
    return this.prisma.aIAgent.upsert({
      where: { workspaceId },
      update: {
        name: body.name,
        instructions: body.instructions ?? 'Prompt base de treinamento da clínica.',
        customInstructions: body.customInstructions ?? '',
        isActive: body.isActive,
      },
      create: {
        name: body.name,
        instructions: body.instructions ?? 'Prompt base de treinamento da clínica.',
        customInstructions: body.customInstructions ?? '',
        isActive: body.isActive ?? true,
        workspaceId,
      },
    });
  }

  /** Reseta as instruções customizadas, mantendo apenas a base de treinamento */
  @Post('agent/retrain')
  async retrainAgent(@Request() req: any) {
    const workspaceId = req.user.workspaceId;
    return this.prisma.aIAgent.update({
      where: { workspaceId },
      data: { customInstructions: '' },
    });
  }
}
