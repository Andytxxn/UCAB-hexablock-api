import { Global, Inject, Module, OnApplicationShutdown } from '@nestjs/common';
import { connectDatabase } from '../infrastructure/persistence/database';
import type { DatabaseConnection } from '../infrastructure/persistence/database';
import { readDatabaseSettings } from './database-settings';
import { DATABASE_CONNECTION } from './tokens';

@Global()
@Module({
  providers: [
    {
      provide: DATABASE_CONNECTION,
      useFactory: () => connectDatabase(readDatabaseSettings(process.env)),
    },
  ],
  exports: [DATABASE_CONNECTION],
})
export class DatabaseModule implements OnApplicationShutdown {
  constructor(@Inject(DATABASE_CONNECTION) private readonly connection: DatabaseConnection) {}

  onApplicationShutdown(): Promise<void> {
    return this.connection.close();
  }
}
