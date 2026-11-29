/** Base of every business rule violation. The HTTP layer maps each subclass to a status and a code. */
export abstract class DomainError extends Error {
  constructor(message: string) {
    super(message);
    this.name = new.target.name;
  }
}
