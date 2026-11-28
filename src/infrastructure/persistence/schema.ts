import { sql } from 'drizzle-orm';
import { pgEnum, pgTable, text, timestamp, uniqueIndex, uuid } from 'drizzle-orm/pg-core';

export const userRole = pgEnum('user_role', ['player', 'admin']);

export const users = pgTable(
  'users',
  {
    id: uuid('id').primaryKey(),
    username: text('username').notNull(),
    // Stored already normalised (trimmed, lowercase) by the Email value object.
    email: text('email').notNull(),
    passwordHash: text('password_hash').notNull(),
    role: userRole('role').notNull().default('player'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('users_email_unique').on(table.email),
    // Usernames keep the case the player typed but are unique ignoring it.
    uniqueIndex('users_username_lower_unique').on(sql`lower(${table.username})`),
  ],
);

export type UserRow = typeof users.$inferSelect;
