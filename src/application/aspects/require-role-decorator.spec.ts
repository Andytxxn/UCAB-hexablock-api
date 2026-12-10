import { EchoUseCase, StubUseCase } from '../../../tests/support/doubles/stub-use-case';
import { Actor } from '../ports/in/actor';
import { ForbiddenError } from './forbidden-error';
import { RequireRoleDecorator } from './require-role-decorator';

const ADMIN: Actor = { userId: 'user-ada', role: 'admin' };
const PLAYER: Actor = { userId: 'user-ana', role: 'player' };

describe('RequireRoleDecorator', () => {
  it('should_return_inner_result_when_actor_has_the_required_role', async () => {
    // Arrange
    const inner = StubUseCase.returning<string, number>(42);
    const useCase = new RequireRoleDecorator(inner, 'admin');

    // Act
    const result = await useCase.execute({ actor: ADMIN, input: 'level' });

    // Assert
    expect(result).toBe(42);
  });

  it('should_throw_forbidden_and_skip_inner_when_actor_lacks_the_required_role', async () => {
    // Arrange
    const inner = StubUseCase.returning<string, number>(42);
    const useCase = new RequireRoleDecorator(inner, 'admin');

    // Act
    const execution = useCase.execute({ actor: PLAYER, input: 'level' });

    // Assert
    await expect(execution).rejects.toThrow(ForbiddenError);
    expect(inner.executed).toBe(false);
  });

  it('should_pass_only_the_input_to_inner_when_actor_has_the_required_role', async () => {
    // Arrange
    const useCase = new RequireRoleDecorator(new EchoUseCase<string>(), 'admin');

    // Act
    const received = await useCase.execute({ actor: ADMIN, input: 'level' });

    // Assert
    expect(received).toBe('level');
  });

  it('should_propagate_inner_error_when_inner_fails', async () => {
    // Arrange
    const error = new Error('storage unavailable');
    const useCase = new RequireRoleDecorator(StubUseCase.failing<string, number>(error), 'admin');

    // Act
    const execution = useCase.execute({ actor: ADMIN, input: 'level' });

    // Assert
    await expect(execution).rejects.toBe(error);
  });
});
