
import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { AppModule } from './app.module.js';
import { ConfigService } from '@nestjs/config';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
console.log("Storage path:", process.env.storage_path);
  const configService = app.get(ConfigService);
console.log("process.env:", process.env.storage_path);
console.log("ConfigService:", configService.get("storage_path"));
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
