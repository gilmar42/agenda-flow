import { Module } from '@nestjs/common';
import { PrismaModule } from '../../prisma/prisma.module';
import { AppointmentsModule } from '../appointments/appointments.module';
import { AutoSchedulingController } from './auto-scheduling.controller';
import { AutoSchedulingService } from './auto-scheduling.service';

@Module({
  imports: [PrismaModule, AppointmentsModule],
  controllers: [AutoSchedulingController],
  providers: [AutoSchedulingService],
  exports: [AutoSchedulingService],
})
export class AutoSchedulingModule {}
