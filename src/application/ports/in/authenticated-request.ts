/**
 * What an entry point (e.g. an HTTP controller) passes to a protected use case: the raw access token
 * and the input. The authorization aspect turns it into an `ActorRequest`.
 */
export interface AuthenticatedRequest<TIn> {
  /** Empty when the caller sent none. */
  readonly accessToken: string;
  readonly input: TIn;
}
