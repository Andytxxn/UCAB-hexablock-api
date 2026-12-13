/** An authenticated caller tried to run a use case that its role does not allow. */
export class ForbiddenError extends Error {
  constructor() {
    super('Your role does not allow this operation');
    this.name = 'ForbiddenError';
  }
}
