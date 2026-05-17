import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  UseGuards,
  Request,
} from '@nestjs/common';
import {
  AppointmentsService,
  CreateAppointmentData,
} from './appointments.service';
import { AppointmentStatus } from '@prisma/client';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { SubscriptionGuard } from '../auth/guards/subscription.guard';

interface UserRequest extends Request {
  user: {
    userId: string;
    email: string;
    workspaceId: string;
    role: string;
  };
}

@Controller('appointments')
@UseGuards(JwtAuthGuard, SubscriptionGuard)
export class AppointmentsController {
  constructor(private readonly appointmentsService: AppointmentsService) {}

  @Post()
  create(
    @Request() req: UserRequest,
    @Body()
    createAppointmentDto: CreateAppointmentData,
  ) {
    const { workspaceId } = req.user;
    return this.appointmentsService.create(workspaceId, createAppointmentDto);
  }

  @Get()
  findAll(@Request() req: UserRequest) {
    const { workspaceId } = req.user;
    return this.appointmentsService.findAll(workspaceId);
  }

  @Get(':id')
  findOne(@Request() req: UserRequest, @Param('id') id: string) {
    const { workspaceId } = req.user;
    return this.appointmentsService.findOne(id, workspaceId);
  }

  @Patch(':id/status')
  updateStatus(
    @Request() req: UserRequest,
    @Param('id') id: string,
    @Body('status') status: AppointmentStatus,
  ) {
    const { workspaceId } = req.user;
    return this.appointmentsService.updateStatus(id, status, workspaceId);
  }
}
