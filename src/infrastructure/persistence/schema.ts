import { sql } from 'drizzle-orm';
import {
  boolean,
  check,
  foreignKey,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';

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

// One progress per (user, game). game_id has no foreign key: the registered games are configuration
// (src/main/games.ts), not data, so a fifth variant needs no migration.
export const playerProgress = pgTable(
  'player_progress',
  {
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    gameId: text('game_id').notNull(),
    highScore: integer('high_score').notNull().default(0),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    primaryKey({ name: 'player_progress_pk', columns: [table.userId, table.gameId] }),
    check('player_progress_high_score_check', sql`${table.highScore} >= 0`),
    // Leaderboard of an endless game: one game, best high scores first.
    index('player_progress_game_high_score_idx').on(table.gameId, table.highScore.desc()),
  ],
);

// The best result per level lives in its own table so the per-level leaderboard is a plain query.
export const levelRecords = pgTable(
  'level_records',
  {
    userId: uuid('user_id').notNull(),
    gameId: text('game_id').notNull(),
    levelNumber: integer('level_number').notNull(),
    stars: smallint('stars').notNull(),
    bestScore: integer('best_score').notNull(),
    completed: boolean('completed').notNull(),
  },
  (table) => [
    primaryKey({
      name: 'level_records_pk',
      columns: [table.userId, table.gameId, table.levelNumber],
    }),
    foreignKey({
      name: 'level_records_progress_fk',
      columns: [table.userId, table.gameId],
      foreignColumns: [playerProgress.userId, playerProgress.gameId],
    }).onDelete('cascade'),
    check('level_records_level_number_check', sql`${table.levelNumber} >= 1`),
    check('level_records_stars_check', sql`${table.stars} between 0 and 3`),
    check('level_records_best_score_check', sql`${table.bestScore} >= 0`),
    // Leaderboard of one level, best scores first; its game_id prefix also narrows the game total.
    index('level_records_game_level_best_score_idx').on(
      table.gameId,
      table.levelNumber,
      table.bestScore.desc(),
    ),
  ],
);

export type PlayerProgressRow = typeof playerProgress.$inferSelect;
export type LevelRecordRow = typeof levelRecords.$inferSelect;

export const levelDifficulty = pgEnum('level_difficulty', ['easy', 'medium', 'hard']);

// One generic table for the levels of every level-based game (API-05, API-08). The common part has
// its own columns; the gameId-specific section is `data`, stored as JSONB and never queried.
export const levelDefinitions = pgTable(
  'level_definitions',
  {
    // Derived from game_id and number by the domain, e.g. "hexa-fit-3".
    id: text('id').primaryKey(),
    gameId: text('game_id').notNull(),
    number: integer('number').notNull(),
    difficulty: levelDifficulty('difficulty').notNull(),
    data: jsonb('data').$type<Record<string, unknown>>().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    // One level per number in each game; also serves the list of a game sorted by number.
    uniqueIndex('level_definitions_game_number_unique').on(table.gameId, table.number),
    check('level_definitions_number_check', sql`${table.number} >= 1`),
  ],
);

export type LevelDefinitionRow = typeof levelDefinitions.$inferSelect;
