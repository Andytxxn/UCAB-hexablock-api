import { DomainError } from '../shared/domain-error';

/** A level definition breaks the rules of the common part (number, difficulty, data). */
export class InvalidLevelError extends DomainError {
  constructor(message: string) {
    super(message);
  }
}

/** The game has levels, but none with that number. */
export class LevelNotFoundError extends DomainError {
  constructor(gameId: string, number: number) {
    super(`Level ${number} of game "${gameId}" does not exist`);
  }
}
