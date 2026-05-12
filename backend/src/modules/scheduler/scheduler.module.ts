import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { SchedulerService } from './scheduler.service';
import { WhatsappModule } from '../whatsapp/whatsapp.module';
import { AIModule } from '../ai/ai.module';
import { PrismaModule } from '../../prisma/prisma.module';
import { QueueModule } from '../queue/queue.module';
import { AutoSchedulingModule } from '../auto-scheduling/auto-scheduling.module';

@Module({
  imports: [
    ScheduleModule.forRoot(),
    WhatsappModule,
    AIModule,
    PrismaModule,
    QueueModule,
    AutoSchedulingModule,
  ],
  providers: [SchedulerService],
  exports: [SchedulerService],
})
export class SchedulerModule {}
