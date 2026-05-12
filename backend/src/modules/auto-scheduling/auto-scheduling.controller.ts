import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Request,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { SubscriptionGuard } from '../auth/guards/subscription.guard';
import {
  AutoSchedulingService,
  UpsertAutoSchedulingDto,
} from './auto-scheduling.service';

interface UserRequest extends Request {
  user: {
    workspaceId: string;
  };
}

@Controller('auto-scheduling')
@UseGuards(JwtAuthGuard, SubscriptionGuard)
export class AutoSchedulingController {
  constructor(private readonly autoSchedulingService: AutoSchedulingService) {}

  @Get()
  findAll(@Request() req: UserRequest) {
    return this.autoSchedulingService.findAll(req.user.workspaceId);
  }

  @Post()
  upsert(@Request() req: UserRequest, @Body() body: UpsertAutoSchedulingDto) {
    return this.autoSchedulingService.upsert(req.user.workspaceId, body);
  }

  @Post('run-due')
  processDue(@Request() req: UserRequest) {
    return this.autoSchedulingService.processDue(req.user.workspaceId);
  }

  @Patch(':id/active')
  updateActive(
    @Request() req: UserRequest,
    @Param('id') id: string,
    @Body('active') active: boolean,
  ) {
    return this.autoSchedulingService.updateActive(id, req.user.workspaceId, active);
  }

  @Delete(':id')
  remove(@Request() req: UserRequest, @Param('id') id: string) {
    return this.autoSchedulingService.remove(id, req.user.workspaceId);
  }
}
