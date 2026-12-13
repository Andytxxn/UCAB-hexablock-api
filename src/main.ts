import { existsSync } from 'node:fs';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { readCorsOrigins, setupCors } from './main/cors';
import { setupSwagger } from './main/swagger';

async function bootstrap() {
  // Local development reads .env when present; deployments set real environment variables instead.
  if (existsSync('.env')) process.loadEnvFile('.env');

  const app = await NestFactory.create(AppModule);
  app.enableShutdownHooks();
  setupCors(app, readCorsOrigins(process.env));
  setupSwagger(app);
  await app.listen(process.env.PORT ?? 3000);
}
void bootstrap();
