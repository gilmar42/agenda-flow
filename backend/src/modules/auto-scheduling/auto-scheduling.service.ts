import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { AppointmentsService } from '../appointments/appointments.service';
import { AppointmentStatus, AutoScheduling, Prisma } from '@prisma/client';
import {
  IsBoolean,
  IsDateString,
  IsInt,
  IsOptional,
  IsString,
  Max,
  Min,
} from 'class-validator';

export class UpsertAutoSchedulingDto {
  @IsString()
  clientId!: string;

  @IsOptional()
  @IsString()
  strategy?: string;

  @IsInt()
  @Min(1)
  @Max(365)
  frequencyDays!: number;

  @IsInt()
  @Min(0)
  @Max(23)
  preferredHour!: number;

  @IsOptional()
  @IsInt()
  @Min(15)
  @Max(480)
  durationMinutes?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(30)
  maxAttempts?: number;

  @IsOptional()
  @IsDateString()
  nextScheduleDate?: string;

  @IsOptional()
  @IsString()
  notes?: string;

  @IsOptional()
  @IsBoolean()
  active?: boolean;
}

interface AutoSchedulingConfig {
  frequencyDays: number;
  preferredHour: number;
  durationMinutes: number;
  maxAttempts: number;
}

@Injectable()
export class AutoSchedulingService {
  private readonly logger = new Logger(AutoSchedulingService.name);

  constructor(
    private prisma: PrismaService,
    private appointmentsService: AppointmentsService,
  ) {}

  async findAll(workspaceId: string) {
    return this.prisma.autoScheduling.findMany({
      where: { workspaceId },
      include: { client: true },
      orderBy: [{ active: 'desc' }, { nextScheduleDate: 'asc' }],
    });
  }

  async upsert(workspaceId: string, data: UpsertAutoSchedulingDto) {
    const client = await this.prisma.client.findFirst({
      where: { id: data.clientId, workspaceId },
    });
    if (!client) throw new NotFoundException('Cliente não encontrado');

    const config = this.normalizeConfig(data);
    const prismaConfig = config as unknown as Prisma.InputJsonObject;
    const nextScheduleDate =
      data.nextScheduleDate !== undefined
        ? this.dateAtPreferredHour(data.nextScheduleDate, config.preferredHour)
        : this.dateAtPreferredHour(new Date(), config.preferredHour);

    return this.prisma.autoScheduling.upsert({
      where: {
        clientId_workspaceId: {
          clientId: data.clientId,
          workspaceId,
        },
      },
      update: {
        strategy: data.strategy || 'recurring',
        config: prismaConfig,
        active: data.active ?? true,
        nextScheduleDate,
        notes: data.notes,
      },
      create: {
        clientId: data.clientId,
        workspaceId,
        strategy: data.strategy || 'recurring',
        config: prismaConfig,
        active: data.active ?? true,
        nextScheduleDate,
        notes: data.notes,
      },
      include: { client: true },
    });
  }

  async updateActive(id: string, workspaceId: string, active: boolean) {
    await this.findOneOrThrow(id, workspaceId);
    return this.prisma.autoScheduling.update({
      where: { id },
      data: { active },
      include: { client: true },
    });
  }

  async remove(id: string, workspaceId: string) {
    await this.findOneOrThrow(id, workspaceId);
    return this.prisma.autoScheduling.delete({ where: { id } });
  }

  async processDue(workspaceId?: string) {
    const now = new Date();
    const rules = await this.prisma.autoScheduling.findMany({
      where: {
        active: true,
        nextScheduleDate: { lte: now },
        ...(workspaceId ? { workspaceId } : {}),
      },
      include: { client: true },
      orderBy: { nextScheduleDate: 'asc' },
      take: 50,
    });

    const results: Array<{
      id: string;
      status: string;
      nextScheduleDate: Date;
      appointmentId?: string;
    }> = [];
    for (const rule of rules) {
      results.push(await this.processRule(rule));
    }
    return { processed: results.length, results };
  }

  private async processRule(rule: AutoScheduling & { client: { name: string; phone: string } }) {
    const config = this.parseConfig(rule.config);
    const slot = await this.findAvailableSlot(rule.workspaceId, rule.nextScheduleDate, config);

    if (!slot) {
      const retryAt = this.addDays(rule.nextScheduleDate, 1);
      await this.prisma.autoScheduling.update({
        where: { id: rule.id },
        data: { nextScheduleDate: retryAt },
      });
      this.logger.warn(
        `Nenhum horário livre para regra ${rule.id}. Nova tentativa em ${retryAt.toISOString()}.`,
      );
      return { id: rule.id, status: 'NO_SLOT', nextScheduleDate: retryAt };
    }

    const appointment = await this.appointmentsService.create(rule.workspaceId, {
      clientId: rule.clientId,
      startTime: slot.startTime,
      endTime: slot.endTime,
      status: AppointmentStatus.PENDING,
    });

    const nextScheduleDate = this.addDays(slot.startTime, config.frequencyDays);
    await this.prisma.autoScheduling.update({
      where: { id: rule.id },
      data: { nextScheduleDate },
    });

    this.logger.log(
      `Agendamento automático criado para ${rule.client.name}: ${slot.startTime.toISOString()}`,
    );
    return {
      id: rule.id,
      status: 'SCHEDULED',
      appointmentId: appointment.id,
      nextScheduleDate,
    };
  }

  private async findAvailableSlot(
    workspaceId: string,
    baseDate: Date,
    config: AutoSchedulingConfig,
  ) {
    for (let attempt = 0; attempt < config.maxAttempts; attempt++) {
      const startTime = this.addDays(baseDate, attempt);
      startTime.setHours(config.preferredHour, 0, 0, 0);
      const endTime = new Date(startTime.getTime() + config.durationMinutes * 60 * 1000);

      const conflict = await this.prisma.appointment.findFirst({
        where: {
          workspaceId,
          startTime: { lt: endTime },
          endTime: { gt: startTime },
          status: { not: AppointmentStatus.CANCELLED },
        },
      });

      if (!conflict) return { startTime, endTime };
    }

    return null;
  }

  private normalizeConfig(data: UpsertAutoSchedulingDto): AutoSchedulingConfig {
    return {
      frequencyDays: data.frequencyDays,
      preferredHour: data.preferredHour,
      durationMinutes: data.durationMinutes ?? 60,
      maxAttempts: data.maxAttempts ?? 7,
    };
  }

  private parseConfig(value: unknown): AutoSchedulingConfig {
    const config = value as Partial<AutoSchedulingConfig>;
    return {
      frequencyDays: Number(config.frequencyDays || 30),
      preferredHour: Number(config.preferredHour ?? 9),
      durationMinutes: Number(config.durationMinutes || 60),
      maxAttempts: Number(config.maxAttempts || 7),
    };
  }

  private dateAtPreferredHour(value: string | Date, preferredHour: number) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
      throw new BadRequestException('nextScheduleDate inválida');
    }
    date.setHours(preferredHour, 0, 0, 0);
    return date;
  }

  private addDays(value: Date, days: number) {
    const date = new Date(value);
    date.setDate(date.getDate() + days);
    return date;
  }

  private async findOneOrThrow(id: string, workspaceId: string) {
    const rule = await this.prisma.autoScheduling.findFirst({
      where: { id, workspaceId },
    });
    if (!rule) throw new NotFoundException('Regra de agendamento automático não encontrada');
    return rule;
  }
}
