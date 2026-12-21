
import dotenv from 'dotenv';
import { NestFactory } from '@nestjs/core';
import { EncryptionService } from './common/encryption/encryption.service.js';
import { EncryptionInterceptor } from './common/encryption/encryption.interceptor.js';
import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiResponseInterceptor } from './common/interceptors/api-response.interceptor.js';
import { ApiExceptionFilter } from './common/filters/api-exception.filter.js';

async function bootstrap() {
  const envFile = `.env.${process.env.APP_ENV}`;
  const result = dotenv.config({ path: envFile });

  if (result.error) {
    throw new Error(`Unable to load ${envFile}: ${result.error.message}`);
  }
  process.env.TZ = 'Asia/Kolkata';
  console.log(
    'Application timezone:',
    Intl.DateTimeFormat().resolvedOptions().timeZone,
  );

  const { AppModule } = await import('./app.module.js');

  const app = await NestFactory.create(AppModule);

  const encryptionService = app.get(EncryptionService);

  app.useGlobalInterceptors(
    new EncryptionInterceptor(encryptionService),
    new ApiResponseInterceptor(),
  );
  app.useGlobalFilters(new ApiExceptionFilter());
  const configService = app.get(ConfigService);
  const port = configService.get<number>('PORT')!;
  const frontendUrl = configService.get<string>('FRONTEND_URL')!;

  app.setGlobalPrefix('api/v1');

  app.enableCors({
    origin: frontendUrl,
    credentials: true,
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  await app.listen(port);

  console.log(`Server running on port ${port}`);
}

void bootstrap();
