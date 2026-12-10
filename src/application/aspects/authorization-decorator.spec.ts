import { FakeTokenVerifier } from '../../../tests/support/doubles/fake-token-verifier';
import { EchoUseCase, StubUseCase } from '../../../tests/support/doubles/stub-use-case';
import { ActorRequest } from '../ports/in/actor';
import { AuthorizationDecorator } from './authorization-decorator';
import { NotAuthenticatedError } from './not-authenticated-error';

const verifier = new FakeTokenVerifier().accept('valid-token', {
  userId: 'user-ana',
  username: 'ana',
  role: 'player',
});

describe('AuthorizationDecorator', () => {
  it.each([
    ['token is empty', ''],
    ['token is not valid', 'forged-token'],
  ])('should_throw_not_authenticated_and_skip_inner_when_%s', async (_condition, accessToken) => {
    // Arrange
    const inner = StubUseCase.returning<ActorRequest<string>, number>(42);
    const useCase = new AuthorizationDecorator(inner, verifier);

    // Act
    const execution = useCase.execute({ accessToken, input: 'question' });

    // Assert
    await expect(execution).rejects.toThrow(NotAuthenticatedError);
    expect(inner.executed).toBe(false);
  });

  it('should_return_inner_result_when_token_is_valid', async () => {
    // Arrange
    const inner = StubUseCase.returning<ActorRequest<string>, number>(42);
    const useCase = new AuthorizationDecorator(inner, verifier);

    // Act
    const result = await useCase.execute({ accessToken: 'valid-token', input: 'question' });

    // Assert
    expect(result).toBe(42);
  });

  it('should_pass_the_input_with_the_actor_of_the_token_when_token_is_valid', async () => {
    // Arrange
    const useCase = new AuthorizationDecorator(new EchoUseCase<ActorRequest<string>>(), verifier);

    // Act
    const received = await useCase.execute({ accessToken: 'valid-token', input: 'question' });

    // Assert
    expect(received).toEqual({ actor: { userId: 'user-ana', role: 'player' }, input: 'question' });
  });

  it('should_propagate_inner_error_when_inner_fails', async () => {
    // Arrange
    const error = new Error('storage unavailable');
    const inner = StubUseCase.failing<ActorRequest<string>, number>(error);
    const useCase = new AuthorizationDecorator(inner, verifier);

    // Act
    const execution = useCase.execute({ accessToken: 'valid-token', input: 'question' });

    // Assert
    await expect(execution).rejects.toBe(error);
  });
});
