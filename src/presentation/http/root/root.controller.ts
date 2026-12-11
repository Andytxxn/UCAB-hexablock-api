import { Controller, Get } from '@nestjs/common';
import { ApiIndexDto } from './api-index.dto';

/** Display name of the API, shared by GET / and the Swagger document. */
export const API_NAME = 'HexaBlock Suite API';

/** Answers GET / so that opening the base URL shows where the documentation and the health check are. */
@Controller()
export class RootController {
  @Get()
  index(): ApiIndexDto {
    return { name: API_NAME, docs: '/docs', health: '/health' };
  }
}
