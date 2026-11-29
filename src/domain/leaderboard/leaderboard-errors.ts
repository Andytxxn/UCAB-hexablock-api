import { DomainError } from '../shared/domain-error';

/** A leaderboard was asked for with a level or a limit it cannot have. */
export class InvalidLeaderboardQueryError extends DomainError {
  constructor(message: string) {
    super(message);
  }
}
