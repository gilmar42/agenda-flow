import { Controller, Get, Request, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { MessagesService } from './messages.service';

interface AuthenticatedRequest extends Request {
  user: {
    workspaceId: string;
  };
}

@Controller('messages')
@UseGuards(JwtAuthGuard)
export class MessagesController {
  constructor(private readonly messagesService: MessagesService) {}

  @Get('conversations')
  findConversations(@Request() req: AuthenticatedRequest) {
    return this.messagesService.findConversations(req.user.workspaceId);
  }
}
