import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class MessagesService {
  constructor(private prisma: PrismaService) {}

  async findConversations(workspaceId: string) {
    const logs = await this.prisma.messageLog.findMany({
      where: {
        appointment: { workspaceId },
      },
      include: {
        appointment: {
          include: {
            client: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });

    const conversations = new Map<string, (typeof logs)[number][]>();
    for (const log of logs) {
      const clientId = log.appointment.clientId;
      const items = conversations.get(clientId) || [];
      items.push(log);
      conversations.set(clientId, items);
    }

    return Array.from(conversations.values()).map((items) => {
      const latest = items[0];
      return {
        id: latest.appointment.clientId,
        client: {
          id: latest.appointment.client.id,
          name: latest.appointment.client.name,
          phone: latest.appointment.client.phone,
        },
        lastMessage: latest.content,
        lastMessageAt: latest.createdAt,
        status: latest.status,
        agentAction: latest.type,
        messages: items
          .slice()
          .reverse()
          .map((item) => ({
            id: item.id,
            content: item.content,
            type: item.type,
            status: item.status,
            createdAt: item.createdAt,
            appointmentId: item.appointmentId,
          })),
      };
    });
  }
}
