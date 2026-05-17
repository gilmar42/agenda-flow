import {
  Injectable,
  OnModuleInit,
  OnModuleDestroy,
  Logger,
} from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  private readonly logger = new Logger(PrismaService.name);

  constructor() {
    if (!process.env.DATABASE_URL) {
      throw new Error('DATABASE_URL must be defined');
    }

    super();
  }

  async onModuleInit() {
    let retries = 5;
    while (retries > 0) {
      try {
        await this.$connect();
        this.logger.log(
          '✅ Conexão com o banco de dados MySQL estabelecida com sucesso.',
        );
        return; // Sucesso, sair da função
      } catch (error) {
        retries--;
        this.logger.error(
          `❌ Falha ao conectar ao banco de dados. Tentando novamente em 5s... (Tentativas restantes: ${retries})`,
        );
        if (retries === 0) throw error;
        await new Promise((resolve) => setTimeout(resolve, 5000));
      }
    }
  }

  async onModuleDestroy() {
    await this.$disconnect();
    this.logger.log('Banco de dados desconectado.');
  }
}
