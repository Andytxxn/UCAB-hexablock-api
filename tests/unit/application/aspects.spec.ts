import { AspectsTestAPI } from '../../support/api/aspects-test-api';

/*
 * The cached use case answers `<input>#<run>`: `top#1` is what its first run gave for `top`, so the same
 * answer twice means the second one came from the cache.
 */
describe('Aspects over the use cases: authorization, role check and result cache (AOP)', () => {
  it('should_hand_the_use_case_the_actor_of_the_token_when_the_token_is_valid', async () => {
    // Arrange
    const aspect = new AspectsTestAPI().givenTheValidTokenIsOf('user-7', 'admin');

    // Act
    await aspect.whenTheProtectedUseCaseIsCalledWith('a valid token');

    // Assert
    aspect.thenTheUseCaseReceivesTheActor('user-7', 'admin');
  });

  it.each(['no token', 'a token that is not valid'] as const)(
    'should_refuse_the_caller_without_running_the_use_case_when_it_sends_%s',
    async (token) => {
      // Arrange
      const aspect = new AspectsTestAPI().givenTheValidTokenIsOf('user-7', 'player');

      // Act
      await aspect.whenTheProtectedUseCaseIsCalledWith(token);

      // Assert
      aspect.thenTheCallerIsRefusedAsNotAuthenticated().thenTheUseCaseDidNotRun();
    },
  );

  it('should_let_the_error_through_when_the_protected_use_case_fails', async () => {
    // Arrange
    const aspect = new AspectsTestAPI()
      .givenTheValidTokenIsOf('user-7', 'player')
      .givenTheUseCaseFails();

    // Act
    await aspect.whenTheProtectedUseCaseIsCalledWith('a valid token');

    // Assert
    aspect.thenTheErrorOfTheUseCaseReachesTheCaller();
  });

  it('should_run_the_use_case_with_the_input_alone_when_the_actor_has_the_role', async () => {
    // Arrange
    const aspect = new AspectsTestAPI();

    // Act
    await aspect.whenTheAdminOnlyUseCaseIsCalledByA('admin');

    // Assert
    aspect.thenTheUseCaseReceivesOnlyTheInput();
  });

  it('should_refuse_the_actor_without_running_the_use_case_when_it_lacks_the_role', async () => {
    // Arrange
    const aspect = new AspectsTestAPI();

    // Act
    await aspect.whenTheAdminOnlyUseCaseIsCalledByA('player');

    // Assert
    aspect.thenTheCallerIsRefusedAsForbidden().thenTheUseCaseDidNotRun();
  });

  it('should_let_the_error_through_when_the_admin_only_use_case_fails', async () => {
    // Arrange
    const aspect = new AspectsTestAPI().givenTheUseCaseFails();

    // Act
    await aspect.whenTheAdminOnlyUseCaseIsCalledByA('admin');

    // Assert
    aspect.thenTheErrorOfTheUseCaseReachesTheCaller();
  });

  it('should_serve_the_cached_answer_without_running_the_use_case_when_it_is_asked_again_in_time', async () => {
    // Arrange
    const aspect = new AspectsTestAPI()
      .givenTheCacheKeepsAnswers(30_000)
      .givenItWasAlreadyAskedFor('top')
      .givenTimePasses(29_999);

    // Act
    await aspect.whenTheCachedUseCaseIsAskedFor('top');

    // Assert
    aspect.thenTheAnswersAre('top#1').thenTheUseCaseRanTimes(1);
  });

  it('should_run_the_use_case_again_when_the_answer_is_too_old', async () => {
    // Arrange
    const aspect = new AspectsTestAPI()
      .givenTheCacheKeepsAnswers(30_000)
      .givenItWasAlreadyAskedFor('top')
      .givenTimePasses(30_000);

    // Act
    await aspect.whenTheCachedUseCaseIsAskedFor('top');

    // Assert
    aspect.thenTheAnswersAre('top#2');
  });

  it('should_run_the_use_case_for_each_input_when_the_inputs_differ', async () => {
    // Arrange
    const aspect = new AspectsTestAPI().givenItWasAlreadyAskedFor('top');

    // Act
    await aspect.whenTheCachedUseCaseIsAskedFor('bottom');

    // Assert
    aspect.thenTheAnswersAre('bottom#2');
  });

  it('should_share_one_answer_when_two_inputs_mean_the_same', async () => {
    // Arrange: the cache of these tests ignores the case of the input
    const aspect = new AspectsTestAPI().givenItWasAlreadyAskedFor('top');

    // Act
    await aspect.whenTheCachedUseCaseIsAskedFor('TOP');

    // Assert
    aspect.thenTheAnswersAre('top#1');
  });

  it('should_not_keep_a_failure_when_the_use_case_fails', async () => {
    // Arrange
    const aspect = new AspectsTestAPI()
      .givenTheRunOfTheUseCaseFails(1)
      .givenItWasAlreadyAskedFor('top');

    // Act
    await aspect.whenTheCachedUseCaseIsAskedFor('top');

    // Assert
    aspect.thenTheAnswersAre('top#2');
  });

  it('should_let_the_error_through_when_the_cached_use_case_fails', async () => {
    // Arrange
    const aspect = new AspectsTestAPI().givenTheRunOfTheUseCaseFails(1);

    // Act
    await aspect.whenTheCachedUseCaseIsAskedFor('top');

    // Assert
    aspect.thenTheCallFails();
  });

  it('should_run_the_use_case_once_when_the_same_input_is_asked_twice_at_the_same_time', async () => {
    // Arrange
    const aspect = new AspectsTestAPI();

    // Act
    await aspect.whenItIsAskedAtTheSameTimeFor('top', 'top');

    // Assert
    aspect.thenTheAnswersAre('top#1', 'top#1').thenTheUseCaseRanTimes(1);
  });

  it('should_forget_the_oldest_answer_when_the_cache_is_full', async () => {
    // Arrange: room for two answers, and a third one comes
    const aspect = new AspectsTestAPI()
      .givenTheCacheKeepsAnswers(30_000, 2)
      .givenItWasAlreadyAskedFor('first', 'second', 'third');

    // Act
    await aspect.whenItIsAskedAtTheSameTimeFor('third', 'first');

    // Assert: `third` is still cached, `first` had to run again
    aspect.thenTheAnswersAre('third#3', 'first#4');
  });
});
