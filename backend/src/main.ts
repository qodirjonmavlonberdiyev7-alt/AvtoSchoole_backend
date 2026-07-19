import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { ConfigService } from '@nestjs/config';
import helmet from 'helmet';
import * as path from 'path';
import { AppModule } from './app.module';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';

const DEFAULT_JWT_SECRETS = ['change-me-access-secret', 'change-me-refresh-secret'];

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, { bufferLogs: true });
  const config = app.get(ConfigService);

  // Refuse to boot in production with the placeholder secrets from .env.example - shipping
  // those live would make every access/refresh token forgeable by anyone who's read the repo.
  if (config.get<string>('env') === 'production') {
    const accessSecret = config.get<string>('jwt.accessSecret');
    const refreshSecret = config.get<string>('jwt.refreshSecret');
    if (DEFAULT_JWT_SECRETS.includes(accessSecret ?? '') || DEFAULT_JWT_SECRETS.includes(refreshSecret ?? '')) {
      throw new Error(
        'JWT_ACCESS_SECRET/JWT_REFRESH_SECRET are still set to their placeholder values - generate real random ' +
          'secrets (e.g. `openssl rand -base64 48`) before running in production.',
      );
    }
  }

  // No CORS_ORIGIN set (local dev) -> wide open so the frontend can run on any localhost port.
  // Set in production to a comma-separated allow-list of the real frontend origin(s).
  const corsOrigin = config.get<string[] | undefined>('corsOrigin');
  app.enableCors(corsOrigin ? { origin: corsOrigin, credentials: true } : { origin: true });

  app.use(
    helmet({
      // Swagger UI at /api/docs needs to load its own inline scripts/styles - a strict default
      // CSP would break it, and this API has no server-rendered HTML of its own to protect.
      contentSecurityPolicy: false,
      // Uploaded images (avatars, report/note/insurance photos) are meant to be <img>-embedded
      // by the frontend, which runs on a different origin (a different port in dev, and
      // potentially a different domain in some prod setups) - helmet's "same-origin" default
      // silently blocks the browser from rendering them (curl still works fine, since this is a
      // browser-only enforcement), leaving a broken/empty image with no visible error.
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    }),
  );

  // Report photo uploads are written to <cwd>/uploads/reports (see ReportsController) and
  // served back from here, outside the /api prefix, so the frontend can <img src> them directly.
  app.useStaticAssets(path.join(process.cwd(), 'uploads'), { prefix: '/uploads' });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    }),
  );
  app.useGlobalFilters(new HttpExceptionFilter());
  app.setGlobalPrefix('api');

  const swaggerConfig = new DocumentBuilder()
    .setTitle('AvtoSchoole CRM API')
    .setDescription('Avto maktab CRM uchun backend API hujjatlari')
    .setVersion('0.1.0')
    .addBearerAuth()
    .build();
  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('api/docs', app, document);

  const port = config.get<number>('port') ?? 3000;
  await app.listen(port);
  // eslint-disable-next-line no-console
  console.log(`AvtoSchoole backend running on http://localhost:${port}/api`);
  // eslint-disable-next-line no-console
  console.log(`Swagger docs: http://localhost:${port}/api/docs`);
}

bootstrap();
