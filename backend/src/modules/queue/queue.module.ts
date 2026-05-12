import { Module, Global, Logger } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { AIAnalysisProcessor } from './ai-analysis.processor';
import { NotificationProcessor } from './notification.processor';
import { CRMProcessor } from './crm.processor';
import { AIModule } from '../ai/ai.module';
import { WhatsappModule } from '../whatsapp/whatsapp.module';
import { PrismaModule } from '../../prisma/prisma.module';

@Global()
@Module({
  imports: [
    BullModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: (configService: ConfigService) => {
        const host = configService.get('REDIS_HOST');
        const port = configService.get('REDIS_PORT', 6379);

        // Se estiver em desenvolvimento e sem Redis real, usamos o Mock para não sujar o terminal
        if (!host || host === '127.0.0.1' || host === 'localhost') {
          try {
            // eslint-disable-next-line @typescript-eslint/no-require-imports
            const RedisMock = require('ioredis-mock');
            Logger.log(
              'Usando Mock de Redis para as filas do BullMQ.',
              'QueueModule',
            );
            return {
              connection: new RedisMock(),
            };
          } catch {
            Logger.warn(
              'ioredis-mock não instalado. Continuando com Redis padrão.',
              'QueueModule',
            );
          }
        }

        return {
          connection: {
            host: host || 'localhost',
            port: Number(port),
            retryStrategy: (times) => {
              if (times > 3) {
                Logger.error(
                  'Falha ao conectar no Redis após 3 tentativas. Continuando boot em modo degradado...',
                  'QueueModule',
                );
                return null;
              }
              return Math.min(times * 100, 3000);
            },
          },
        };
      },
      inject: [ConfigService],
    }),
    BullModule.registerQueue(
      { name: 'notifications' },
      { name: 'ai-analysis' },
      { name: 'crm' },
    ),
    AIModule,
    WhatsappModule,
    PrismaModule,
  ],
  providers: [AIAnalysisProcessor, NotificationProcessor, CRMProcessor],
  exports: [BullModule],
})
export class QueueModule {}
