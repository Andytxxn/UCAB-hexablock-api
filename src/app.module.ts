import { Module, ValidationPipe } from '@nestjs/common';
import { APP_FILTER, APP_PIPE } from '@nestjs/core';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AuthModule } from './main/auth.module';
import { DatabaseModule } from './main/database.module';
import { LeaderboardModule } from './main/leaderboard.module';
import { LevelsModule } from './main/levels.module';
import { ProgressModule } from './main/progress.module';
import { ErrorResponseFilter } from './presentation/http/errors/error-response.filter';
import { HealthController } from './presentation/http/health/health.controller';

@Module({
  imports: [DatabaseModule, AuthModule, ProgressModule, LeaderboardModule, LevelsModule],
  controllers: [AppController, HealthController],
  providers: [
    AppService,
    // Registered as providers rather than in main.ts so tests that boot AppModule get them too.
    { provide: APP_FILTER, useClass: ErrorResponseFilter },
    // whitelist drops unknown properties, so a client cannot smuggle in fields such as `role`.
    { provide: APP_PIPE, useValue: new ValidationPipe({ whitelist: true }) },
  ],
})
export class AppModule {}
