import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ApiIndexDto } from './api-index.dto';

/** Display name of the API, shared by GET / and the Swagger document. */
export const API_NAME = 'HexaBlock Suite API';

/** Answers GET / so that opening the base URL shows where the documentation and the health check are. */
@ApiTags('api')
@Controller()
export class RootController {
  @Get()
  @ApiOperation({
    summary: 'Name the API and link its documentation and health check (no authentication)',
  })
  @ApiOkResponse({ type: ApiIndexDto })
  index(): ApiIndexDto {
    return { name: API_NAME, docs: '/docs', health: '/health' };
  }
}
