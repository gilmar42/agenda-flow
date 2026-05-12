import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { Logger, Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { AIService } from '../ai/ai.service';
import { WhatsappService } from '../whatsapp/whatsapp.service';

@Injectable()
@Processor('crm')
export class CRMProcessor extends WorkerHost {
  private readonly logger = new Logger(CRMProcessor.name);

  constructor(
    private prisma: PrismaService,
    private aiService: AIService,
    private whatsappService: WhatsappService,
  ) {
    super();
  }

  async process(job: Job<{ clientId: string; workspaceId: string }>): Promise<void> {
    const { clientId, workspaceId } = job.data;
    
    const client = await this.prisma.client.findUnique({
      where: { id: clientId },
      include: { workspace: true },
    });

    if (!client) return;

    this.logger.log(`🤖 Iniciando re-engajamento proativo para ${client.name}`);

    try {
      const message = await this.aiService.generateCRMMessage(
        client.workspace.name,
        client.name,
      );

      await this.whatsappService.sendMessage(client.phone, message);
      this.logger.log(`✅ Mensagem de CRM enviada para ${client.name}`);
    } catch (error) {
      this.logger.error(`❌ Erro no re-engajamento de ${client.name}: ${error.message}`);
    }
  }
}
