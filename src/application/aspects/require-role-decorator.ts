import { Role } from '../../domain/user/user';
import { ActorRequest } from '../ports/in/actor';
import { IUseCase } from '../ports/in/use-case';
import { ForbiddenError } from './forbidden-error';
import { UseCaseDecorator } from './use-case-decorator';

/**
 * Role authorization aspect: runs the wrapped use case only when the actor has `role`, and otherwise
 * throws `ForbiddenError` without running it. It goes inside `AuthorizationDecorator`, which supplies
 * the actor: Authorization(RequireRole(useCase)). A caller without a valid token is therefore refused
 * as unauthenticated before its role is looked at.
 *
 * The wrapped use case receives only the input: it is allowed to run, but does not depend on who
 * asked, so it can also be run by trusted code with no caller (e.g. the development seed).
 */
export class RequireRoleDecorator<TIn, TOut> extends UseCaseDecorator<
  ActorRequest<TIn>,
  TOut,
  TIn
> {
  constructor(
    inner: IUseCase<TIn, TOut>,
    private readonly role: Role,
  ) {
    super(inner);
  }

  execute({ actor, input }: ActorRequest<TIn>): Promise<TOut> {
    if (actor.role !== this.role) {
      return Promise.reject(new ForbiddenError());
    }
    return this.inner.execute(input);
  }
}
