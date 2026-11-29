import { eq, sql } from 'drizzle-orm';
import { IUserRepository } from '../../application/ports/out/user-repository.port';
import { Email } from '../../domain/user/email';
import { EmailAlreadyTakenError, UsernameAlreadyTakenError } from '../../domain/user/errors';
import { User } from '../../domain/user/user';
import { Username } from '../../domain/user/username';
import { Database } from './database';
import { UserRow, users } from './schema';

const UNIQUE_VIOLATION = '23505';

/** Adapter: implements the IUserRepository port on Drizzle, for PostgreSQL and PGlite alike. */
export class DrizzleUserRepository implements IUserRepository {
  constructor(private readonly db: Database) {}

  async findByEmail(email: Email): Promise<User | null> {
    const [row] = await this.db.select().from(users).where(eq(users.email, email.value)).limit(1);
    return row ? toDomain(row) : null;
  }

  async findByUsername(username: Username): Promise<User | null> {
    // Same expression as the users_username_lower_unique index, so the lookup can use it.
    const [row] = await this.db
      .select()
      .from(users)
      .where(sql`lower(${users.username}) = lower(${username.value})`)
      .limit(1);
    return row ? toDomain(row) : null;
  }

  async save(user: User): Promise<void> {
    try {
      await this.db.insert(users).values({
        id: user.id,
        username: user.username.value,
        email: user.email.value,
        passwordHash: user.passwordHash,
        role: user.role,
        createdAt: user.createdAt,
      });
    } catch (error) {
      throw translateUniqueViolation(error);
    }
  }

  async updateRole(user: User): Promise<void> {
    await this.db.update(users).set({ role: user.role }).where(eq(users.id, user.id));
  }
}

function toDomain(row: UserRow): User {
  return User.restore({
    id: row.id,
    username: Username.create(row.username),
    email: Email.create(row.email),
    passwordHash: row.passwordHash,
    role: row.role,
    createdAt: row.createdAt,
  });
}

/** Drizzle wraps driver errors; the PostgreSQL error (code, constraint) is its `cause`. */
function translateUniqueViolation(error: unknown): unknown {
  const cause = (error as { cause?: { code?: string; constraint?: string } }).cause;
  if (cause?.code !== UNIQUE_VIOLATION) return error;
  if (cause.constraint === 'users_email_unique') return new EmailAlreadyTakenError();
  if (cause.constraint === 'users_username_lower_unique') return new UsernameAlreadyTakenError();
  return error;
}
