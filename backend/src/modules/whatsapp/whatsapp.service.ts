import {
  BadRequestException,
  Injectable,
  Logger,
  OnModuleInit,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios from 'axios';
import { PrismaService } from '../../prisma/prisma.service';
import { AIService } from '../ai/ai.service';
import { AppointmentStatus } from '@prisma/client';

interface EvolutionResponse {
  data?: unknown;
  message?: string;
}

export interface QRCodeResponse {
  code?: string;
  base64?: string;
  pairingCode?: string;
  count?: number;
}

interface EvolutionInstance {
  instanceName?: string;
  instance?: {
    instanceName: string;
  };
  connectionStatus?: string;
}

export interface WebhookData {
  event: string;
  data: {
    key: {
      remoteJid: string;
      fromMe: boolean;
      id: string;
    };
    message?: {
      conversation?: string;
      extendedTextMessage?: {
        text: string;
      };
    };
  };
}

@Injectable()
export class WhatsappService implements OnModuleInit {
  private readonly logger = new Logger(WhatsappService.name);
  private readonly apiUrl: string;
  private readonly apiToken: string;
  private readonly backendUrl: string;
  private readonly allowSendWhenDisconnected: boolean;

  constructor(
    private configService: ConfigService,
    private prisma: PrismaService,
    private aiService: AIService,
  ) {
    this.apiUrl = this.configService.get<string>('EVOLUTION_API_URL') || '';
    this.apiToken = this.configService.get<string>('EVOLUTION_API_TOKEN') || '';
    this.backendUrl = this.configService.get<string>('BACKEND_URL') || '';
    this.allowSendWhenDisconnected =
      this.configService.get<string>('WHATSAPP_ALLOW_SEND_WHEN_DISCONNECTED') ===
      'true';

    if (!this.apiUrl || !this.apiToken || !this.backendUrl) {
      throw new Error(
        'Configuração obrigatória ausente para WhatsApp: EVOLUTION_API_URL, EVOLUTION_API_TOKEN e BACKEND_URL.',
      );
    }
  }

  async onModuleInit() {
    try {
      this.logger.log('Sincronizando com Evolution API...');
      const instancesResp = await axios.get<any>(
        `${this.apiUrl}/instance/fetchInstances`,
        { headers: { apikey: this.apiToken } },
      );

      // Algumas versoes retornam { data: [...] }, outras o array direto
      const instances = Array.isArray(instancesResp.data)
        ? instancesResp.data
        : instancesResp.data?.data || [];

      const exists = (instances as any[]).find(
        (i) =>
          i.instanceName === 'agenda-flow' ||
          i.instance?.instanceName === 'agenda-flow',
      );

      if (!exists) {
        this.logger.log('Instância "agenda-flow" não encontrada. Criando...');
        await this.createInstance('agenda-flow');
        this.logger.log('✅ Instância "agenda-flow" criada com sucesso.');
      } else {
        const status =
          exists.connectionStatus || exists.instance?.status || 'desconhecido';
        this.logger.log(
          `✅ Instância "agenda-flow" já existe (status: ${status}).`,
        );
      }

      // Sempre atualiza o webhook no startup para garantir sincronia
      await this.setWebhook('agenda-flow');
    } catch (error) {
      this.logger.error(
        'Falha ao sincronizar com Evolution API no startup:',
        error,
      );
    }
  }

  async setWebhook(instanceName: string): Promise<void> {
    try {
      const webhookToken =
        this.configService.get<string>('EVOLUTION_WEBHOOK_TOKEN') ||
        this.apiToken;
      const webhookUrl = `${this.backendUrl}/whatsapp/webhook?token=${encodeURIComponent(webhookToken)}`;
      this.logger.log(
        `Configurando webhook para ${instanceName}: ${webhookUrl}`,
      );

      await axios.post(
        `${this.apiUrl}/webhook/set/${instanceName}`,
        {
          webhook: {
            url: webhookUrl,
            enabled: true,
            webhookByEvents: false,
            events: ['MESSAGES_UPSERT', 'MESSAGES_UPDATE', 'SEND_MESSAGE'],
          },
        },
        { headers: { apikey: this.apiToken } },
      );
      this.logger.log(`✅ Webhook registrado com sucesso.`);
    } catch (error) {
      if (axios.isAxiosError(error)) {
        const status = error.response?.status;
        const data = error.response?.data as { message?: string } | undefined;
        const msg = data?.message || error.message;
        this.logger.error(
          `Falha ao registrar webhook (Status: ${status}): ${msg}`,
        );
      }
    }
  }

  async sendMessage(number: string, message: string): Promise<unknown> {
    try {
      const state = (await this.getConnectionStatus()).toLowerCase();
      if (state !== 'open') {
        if (this.allowSendWhenDisconnected) {
          this.logger.warn(
            `Modo sandbox ativo: mensagem marcada como enviada sem conexão aberta (estado: ${state}).`,
          );
          return {
            sandbox: true,
            accepted: true,
            reason: `instance state: ${state}`,
            number,
          };
        }
        throw new ServiceUnavailableException(
          `WhatsApp não está conectado (estado atual: ${state}).`,
        );
      }

      const response = await axios.post<EvolutionResponse>(
        `${this.apiUrl}/message/sendText/agenda-flow`,
        {
          number,
          options: { delay: 1200, presence: 'composing' },
          textMessage: { text: message },
        },
        { headers: { apikey: this.apiToken } },
      );
      return response.data;
    } catch (error) {
      if (axios.isAxiosError(error)) {
        const evolutionError =
          (error.response?.data as { message?: string } | undefined)?.message ||
          error.message;
        this.logger.error(
          `Erro ao enviar mensagem de WhatsApp: ${evolutionError}`,
        );
        throw new BadRequestException(
          `Falha ao enviar mensagem no WhatsApp: ${evolutionError}`,
        );
      }
      throw error;
    }
  }

  async getConnectionStatus(): Promise<string> {
    try {
      const response = await axios.get<{ instance: { state: string } }>(
        `${this.apiUrl}/instance/connectionState/agenda-flow`,
        { headers: { apikey: this.apiToken } },
      );
      return response.data.instance.state;
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      this.logger.error(`Erro ao buscar status da conexão: ${msg}`);
      return 'DISCONNECTED';
    }
  }

  async getQRCode(phoneNumber?: string): Promise<QRCodeResponse> {
    try {
      const url = phoneNumber
        ? `${this.apiUrl}/instance/connect/agenda-flow?number=${phoneNumber}`
        : `${this.apiUrl}/instance/connect/agenda-flow`;

      const response = await axios.get<QRCodeResponse>(url, {
        headers: { apikey: this.apiToken },
      });
      return response.data;
    } catch (error) {
      this.logger.error('Erro ao buscar QR Code ou Código de Pareamento');
      throw error;
    }
  }

  async logout(): Promise<void> {
    try {
      await axios.delete(`${this.apiUrl}/instance/logout/agenda-flow`, {
        headers: { apikey: this.apiToken },
      });
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      this.logger.error(`Erro ao realizar logout do WhatsApp: ${msg}`);
    }
  }

  async handleWebhook(data: WebhookData): Promise<void> {
    const event = data.event;
    if (event !== 'MESSAGES_UPSERT') return;

    const messageData = data.data;
    const remoteJid = messageData.key.remoteJid;
    const fromMe = messageData.key.fromMe;
    const messageContent =
      messageData.message?.conversation ||
      messageData.message?.extendedTextMessage?.text;

    if (fromMe || !messageContent) return;

    const phone = remoteJid.split('@')[0];
    const normalizedIncomingPhone = phone.replace(/\D/g, '');
    this.logger.log(`Mensagem recebida de ${phone}: ${messageContent}`);

    const client = await this.prisma.client.findFirst({
      where: {
        OR: [
          { phone: normalizedIncomingPhone },
          { phone: { endsWith: normalizedIncomingPhone } },
          { phone: { contains: normalizedIncomingPhone } },
        ],
      },
      select: { id: true, workspaceId: true, phone: true },
    });

    if (!client) {
      this.logger.warn(
        `Nenhum cliente encontrado para o telefone ${normalizedIncomingPhone}`,
      );
      return;
    }

    const appointment = await this.prisma.appointment.findFirst({
      where: {
        clientId: client.id,
        workspaceId: client.workspaceId,
        status: AppointmentStatus.PENDING,
      },
      orderBy: { createdAt: 'desc' },
      include: { client: true },
    });

    if (!appointment) {
      this.logger.warn(
        `Nenhum agendamento pendente encontrado para cliente ${client.id} no workspace ${client.workspaceId}`,
      );
      return;
    }

    const aiResponse = await this.aiService.processConversation(
      appointment.id,
      messageContent,
    );

    await this.sendMessage(phone, aiResponse);
  }

  async createInstance(instanceName: string): Promise<unknown> {
    try {
      const response = await axios.post<EvolutionResponse>(
        `${this.apiUrl}/instance/create`,
        {
          instanceName,
          token: this.apiToken,
          qrcode: true,
          integration: 'WHATSAPP-BAILEYS',
        },
        { headers: { apikey: this.apiToken } },
      );
      return response.data;
    } catch (error) {
      if (axios.isAxiosError(error)) {
        this.logger.error(
          `Erro ao criar instância: ${error.message} - ${JSON.stringify(error.response?.data)}`,
        );
      }
      throw error;
    }
  }
}
