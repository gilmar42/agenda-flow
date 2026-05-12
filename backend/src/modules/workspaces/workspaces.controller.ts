import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  UseGuards,
  Request,
  ForbiddenException,
} from '@nestjs/common';
import { WorkspacesService } from './workspaces.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { Prisma } from '@prisma/client';

@Controller('workspaces')
@UseGuards(JwtAuthGuard)
export class WorkspacesController {
  constructor(private readonly workspacesService: WorkspacesService) {}

  @Post()
  create(@Body() createWorkspaceDto: Prisma.WorkspaceCreateInput) {
    return this.workspacesService.create(createWorkspaceDto);
  }

  @Get()
  findAll(@Request() req: any) {
    return this.workspacesService.findAll(req.user.workspaceId);
  }

  @Get(':id')
  findOne(@Request() req: any, @Param('id') id: string) {
    this.assertSameWorkspace(req.user.workspaceId, id);
    return this.workspacesService.findOne(id);
  }

  @Patch(':id')
  update(
    @Request() req: any,
    @Param('id') id: string,
    @Body() updateWorkspaceDto: Prisma.WorkspaceUpdateInput,
  ) {
    this.assertSameWorkspace(req.user.workspaceId, id);
    return this.workspacesService.update(id, updateWorkspaceDto);
  }

  private assertSameWorkspace(userWorkspaceId: string, targetWorkspaceId: string) {
    if (userWorkspaceId !== targetWorkspaceId) {
      throw new ForbiddenException('Acesso negado a este workspace.');
    }
  }
}
