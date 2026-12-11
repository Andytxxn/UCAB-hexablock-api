import { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { BEARER_AUTH } from '../presentation/http/auth/bearer-auth';
import { API_NAME } from '../presentation/http/root/root.controller';

/** Serves Swagger UI at /docs and the OpenAPI document at /docs-json. */
export function setupSwagger(app: INestApplication): void {
  const config = new DocumentBuilder()
    .setTitle(API_NAME)
    .setDescription(
      'Users, progress, scores and level definitions for the four HexaBlock variants.',
    )
    .setVersion('0.1.0')
    // Adds the Authorize button: paste the token returned by /auth/register or /auth/login.
    .addBearerAuth({ type: 'http', scheme: 'bearer', bearerFormat: 'JWT' }, BEARER_AUTH)
    .build();
  SwaggerModule.setup('docs', app, () => SwaggerModule.createDocument(app, config), {
    swaggerOptions: { persistAuthorization: true },
  });
}
