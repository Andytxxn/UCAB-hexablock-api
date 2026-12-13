import { ActorRequest } from '../ports/in/actor';
import { AuthenticatedRequest } from '../ports/in/authenticated-request';
import { IUseCase } from '../ports/in/use-case';
import { ITokenVerifier } from '../ports/out/token-verifier.port';
import { NotAuthenticatedError } from './not-authenticated-error';
import { UseCaseDecorator } from './use-case-decorator';

/**
 * Authorization aspect: runs the wrapped use case only for a caller with a valid access token, and
 * hands it the actor taken from that token. Without one it throws `NotAuthenticatedError` and the
 * use case is not executed. The wrapped use case never sees the token and cannot be given a user id
 * from anywhere else.
 */
export class AuthorizationDecorator<TIn, TOut> extends UseCaseDecorator<
  AuthenticatedRequest<TIn>,
  TOut,
  ActorRequest<TIn>
> {
  constructor(
    inner: IUseCase<ActorRequest<TIn>, TOut>,
    private readonly tokens: ITokenVerifier,
  ) {
    super(inner);
  }

  async execute({ accessToken, input }: AuthenticatedRequest<TIn>): Promise<TOut> {
    const claims = accessToken ? await this.tokens.verify(accessToken) : null;
    if (claims === null) {
      throw new NotAuthenticatedError();
    }
    return this.inner.execute({ actor: { userId: claims.userId, role: claims.role }, input });
  }
}
