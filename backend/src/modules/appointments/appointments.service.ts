import {
  Injectable,
  ConflictException,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { AppointmentStatus } from '@prisma/client';
import {
  IsDateString,
  IsEnum,
  IsOptional,
  IsString,
  MinLength,
} from 'class-validator';

export class CreateAppointmentData {
  @IsDateString()
  startTime: string | Date;

  @IsDateString()
  endTime: string | Date;

  @IsOptional()
  @IsString()
  @MinLength(2)
  clientName?: string;

  @IsOptional()
  @IsString()
  clientPhone?: string;

  @IsOptional()
  @IsString()
  clientId?: string;

  @IsOptional()
  @IsEnum(AppointmentStatus)
  status?: AppointmentStatus;
}

@Injectable()
export class AppointmentsService {
  constructor(
    private prisma: PrismaService,
    @InjectQueue('notifications') private notificationQueue: Queue,
    @InjectQueue('ai-analysis') private aiQueue: Queue,
  ) {}

  async create(workspaceId: string, data: CreateAppointmentData) {
    const {
      startTime,
      endTime,
      clientName,
      clientPhone,
      clientId: providedClientId,
    } = data;

    let clientId = providedClientId;

    // Se não tiver clientId, mas tiver dados do cliente, fazemos o upsert
    if (!clientId && clientPhone) {
      const client = await this.prisma.client.upsert({
        where: { phone: clientPhone },
        update: {
          name: clientName || undefined,
        },
        create: {
          name: clientName || 'Novo Cliente',
          phone: clientPhone,
          workspaceId,
        },
      });
      clientId = client.id;
    }

    if (!clientId) {
      throw new BadRequestException(
        'Dados do cliente não fornecidos (clientId ou clientPhone).',
      );
    }

    // Concurrency check
    const startTimeParsed = new Date(startTime);
    const endTimeParsed = new Date(endTime);

    const conflict = await this.prisma.appointment.findFirst({
      where: {
        workspaceId,
        startTime: { lt: endTimeParsed },
        endTime: { gt: startTimeParsed },
        status: { not: AppointmentStatus.CANCELLED },
      },
    });

    if (conflict) throw new ConflictException('Horário já ocupado');

    const appointment = await this.prisma.appointment.create({
      data: {
        workspaceId,
        clientId,
        startTime: startTimeParsed,
        endTime: endTimeParsed,
        status: data.status || AppointmentStatus.PENDING,
      },
    });

    // Enfileirar análise de IA e notificações
    try {
      await this.aiQueue.add('analyze-risk', { appointmentId: appointment.id });
      await this.notificationQueue.add('send-confirmation', {
        appointmentId: appointment.id,
      });
    } catch (error) {
      // Silently fail queueing if Redis is not available, so the appointment is still created
      console.error('Erro ao enfileirar tarefas:', error);
    }

    return appointment;
  }

  async findAll(workspaceId: string) {
    return this.prisma.appointment.findMany({
      where: { workspaceId },
      include: { client: true },
      orderBy: { startTime: 'asc' },
    });
  }

  async findOne(id: string, workspaceId: string) {
    const appointment = await this.prisma.appointment.findFirst({
      where: { id, workspaceId },
      include: { client: true },
    });
    if (!appointment) throw new NotFoundException('Agendamento não encontrado');
    return appointment;
  }

  async updateStatus(
    id: string,
    status: AppointmentStatus,
    workspaceId: string,
  ) {
    // Verificamos primeiro se o agendamento pertence ao workspace
    await this.findOne(id, workspaceId);

    return this.prisma.appointment.update({
      where: { id },
      data: { status },
    });
  }
}
