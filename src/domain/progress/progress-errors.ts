import { DomainError } from '../shared/domain-error';

// Same errors as the game client (UCAB-hexablock-game, src/domain/progress/progress-errors.ts), on top
// of this repository's DomainError so the HTTP layer can map them.

export class InvalidGameIdError extends DomainError {
  constructor(value: string) {
    super(`Invalid game id: "${value}". Expected lowercase kebab-case, e.g. "hexa-lines".`);
  }
}

export class InvalidProgressError extends DomainError {
  constructor(message: string) {
    super(message);
  }
}

export class ProgressMismatchError extends DomainError {
  constructor(expected: string, actual: string) {
    super(`Cannot merge progress of "${actual}" into progress of "${expected}"`);
  }
}

export class GameNotFoundError extends DomainError {
  constructor(gameId: string) {
    super(`Game "${gameId}" does not exist`);
  }
}
