import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { Logger, ValidationPipe } from '@nestjs/common';
import { AllExceptionsFilter } from './common/filters/http-exception.filter';
import { json } from 'express';

async function bootstrap() {
  const logger = new Logger('Bootstrap');
  const app = await NestFactory.create(AppModule);
  app.use(
    json({
      verify: (req: any, _res, buf) => {
        req.rawBody = buf;
      },
    }),
  );

  const allowedOrigins = (process.env.ALLOWED_ORIGINS || '')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
  const productionOrigins =
    allowedOrigins.length > 0
      ? allowedOrigins
      : process.env.APP_URL
        ? [process.env.APP_URL]
        : true;

  const corsOrigin = process.env.NODE_ENV === 'production' ? productionOrigins : true;

  app.enableCors({
    origin: corsOrigin,
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS',
    credentials: true,
    allowedHeaders: 'Content-Type, Accept, Authorization, apikey',
  });

  logger.log(`CORS origin policy: ${
    corsOrigin === true ? 'allow-all' : JSON.stringify(corsOrigin)
  }`);

  app.setGlobalPrefix('api');

  // Pipes de validação global
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true, // Remove campos que não estão no DTO
      forbidNonWhitelisted: false, // Não dá erro se houver campos extras, apenas os ignora
      transform: true, // Transforma os tipos automaticamente (ex: string -> number)
    }),
  );

  app.useGlobalFilters(new AllExceptionsFilter());

  const port = process.env.PORT ?? 3001;
  // Ouvir em todas as interfaces para garantir acessibilidade
  await app.listen(port, '0.0.0.0');

  logger.log(`\n🚀 [BACKEND] Online em: http://localhost:${port}`);
  logger.log(`📡 [CORS] Middleware Manual Ativado (Origin Reflection mode)\n`);
}
bootstrap().catch((err) => {
  console.error('❌ Falha crítica no bootstrap do sistema:', err);
});
