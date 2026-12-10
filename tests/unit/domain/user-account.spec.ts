import { UserAccountTestAPI } from '../../support/api/user-account-test-api';

describe('User account: who registers and the rules of its data (API-01)', () => {
  it('should_be_a_player_when_someone_registers', () => {
    // Arrange
    const account = new UserAccountTestAPI();

    // Act
    account.whenSomeoneRegistersWith({ username: 'Hexa_Player' });

    // Assert
    account.thenTheAccountIsAccepted().thenTheRoleIs('player');
  });

  it('should_keep_the_case_of_the_username_when_it_is_valid', () => {
    // Arrange
    const account = new UserAccountTestAPI();

    // Act
    account.whenSomeoneRegistersWith({ username: 'Hexa_Player99' });

    // Assert
    account.thenTheUsernameIs('Hexa_Player99');
  });

  it('should_drop_the_spaces_around_the_username_when_it_has_padding', () => {
    // Arrange
    const account = new UserAccountTestAPI();

    // Act
    account.whenSomeoneRegistersWith({ username: '  hexa  ' });

    // Assert
    account.thenTheUsernameIs('hexa');
  });

  it.each([3, 20])('should_accept_the_username_when_it_has_%i_characters', (characters) => {
    // Arrange
    const account = new UserAccountTestAPI();

    // Act
    account.whenSomeoneRegistersWithAUsernameOf(characters);

    // Assert
    account.thenTheAccountIsAccepted();
  });

  it.each([
    { problem: 'has_2_characters', username: 'ab' },
    { problem: 'has_21_characters', username: 'abcdefghijklmnopqrstu' },
    { problem: 'has_a_space_inside', username: 'hexa player' },
    { problem: 'has_a_hyphen', username: 'hexa-player' },
    { problem: 'has_an_accent', username: 'jugadór' },
    { problem: 'is_only_spaces', username: '     ' },
  ])('should_refuse_the_username_when_it_$problem', ({ username }) => {
    // Arrange
    const account = new UserAccountTestAPI();

    // Act
    account.whenSomeoneRegistersWith({ username });

    // Assert
    account.thenItIsRefusedForIts('username');
  });

  it('should_store_the_email_in_lowercase_without_spaces_when_it_has_uppercase_and_padding', () => {
    // Arrange
    const account = new UserAccountTestAPI();

    // Act
    account.whenSomeoneRegistersWith({ email: '  Player@Example.COM ' });

    // Assert
    account.thenTheEmailIs('player@example.com');
  });

  it('should_accept_the_email_when_it_has_254_characters', () => {
    // Arrange
    const account = new UserAccountTestAPI();

    // Act
    account.whenSomeoneRegistersWithAnEmailOf(254);

    // Assert
    account.thenTheAccountIsAccepted();
  });

  it.each([
    { problem: 'has_no_at_sign', email: 'player.example.com' },
    { problem: 'has_two_at_signs', email: 'player@@example.com' },
    { problem: 'has_no_dot_in_its_domain', email: 'player@example' },
    { problem: 'has_a_space_inside', email: 'pla yer@example.com' },
    { problem: 'is_empty', email: '' },
  ])('should_refuse_the_email_when_it_$problem', ({ email }) => {
    // Arrange
    const account = new UserAccountTestAPI();

    // Act
    account.whenSomeoneRegistersWith({ email });

    // Assert
    account.thenItIsRefusedForIts('email');
  });

  it('should_refuse_the_email_when_it_has_255_characters', () => {
    // Arrange
    const account = new UserAccountTestAPI();

    // Act
    account.whenSomeoneRegistersWithAnEmailOf(255);

    // Assert
    account.thenItIsRefusedForIts('email');
  });

  it.each([8, 128])('should_accept_the_password_when_it_has_%i_characters', (characters) => {
    // Arrange
    const account = new UserAccountTestAPI();

    // Act
    account.whenSomeoneRegistersWithAPasswordOf(characters);

    // Assert
    account.thenTheAccountIsAccepted();
  });

  it('should_keep_the_spaces_of_the_password_when_it_has_padding', () => {
    // Arrange
    const account = new UserAccountTestAPI();

    // Act
    account.whenSomeoneRegistersWith({ password: '  secret  ' });

    // Assert
    account.thenThePasswordIs('  secret  ');
  });

  it.each([7, 129])('should_refuse_the_password_when_it_has_%i_characters', (characters) => {
    // Arrange
    const account = new UserAccountTestAPI();

    // Act
    account.whenSomeoneRegistersWithAPasswordOf(characters);

    // Assert
    account.thenItIsRefusedForIts('password');
  });

  it('should_keep_its_role_when_a_stored_user_is_loaded', () => {
    // Arrange
    const account = new UserAccountTestAPI();

    // Act
    account.whenAStoredUserIsLoadedWithTheRole('admin');

    // Assert
    account.thenTheRoleIs('admin');
  });

  it('should_be_the_same_user_with_the_new_role_when_the_role_changes', () => {
    // Arrange
    const account = new UserAccountTestAPI().givenARegisteredPlayer();

    // Act
    account.whenTheRoleChangesTo('admin');

    // Assert
    account
      .thenTheRoleIs('admin')
      .thenItIsStillTheSameUser()
      .thenTheUserFromBeforeTheChangeIsStillA('player');
  });
});
