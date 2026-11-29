import { Role } from '../../../domain/user/user';

/** The authenticated caller, taken from a verified access token, never from the request body. */
export interface Actor {
  readonly userId: string;
  readonly role: Role;
}

/** Input of a use case that needs an authenticated caller. */
export interface ActorRequest<TIn> {
  readonly actor: Actor;
  readonly input: TIn;
}
