/** A use case that needs an authenticated caller was called without a valid access token. */
export class NotAuthenticatedError extends Error {
  constructor() {
    super('A valid access token is required');
    this.name = 'NotAuthenticatedError';
  }
}
