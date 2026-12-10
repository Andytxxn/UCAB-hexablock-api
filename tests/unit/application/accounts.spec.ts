import { AccountsTestAPI } from '../../support/api/accounts-test-api';

const ANA = { username: 'Ana_99', email: 'ana@example.com', password: 'a strong password' };

describe('Accounts: registering, logging in and changing a role (API-01)', () => {
  it('should_sign_the_new_player_in_when_the_data_is_valid', async () => {
    // Arrange
    const accounts = new AccountsTestAPI();

    // Act
    await accounts.whenSomeoneRegisters(ANA);

    // Assert
    accounts.thenTheySignInAs('user-1', 'Ana_99').thenTheirTokenSaysTheyAre('Ana_99', 'player');
  });

  it('should_store_a_player_with_the_password_hashed_and_the_email_in_lowercase_when_the_data_is_valid', async () => {
    // Arrange
    const accounts = new AccountsTestAPI();

    // Act
    await accounts.whenSomeoneRegisters({ ...ANA, email: '  Ana@Example.COM ' });

    // Assert
    accounts
      .thenTheStoredAccountIs({
        username: 'Ana_99',
        email: 'ana@example.com',
        role: 'player',
      })
      .thenThePasswordIsStoredHashed('a strong password');
  });

  it('should_refuse_the_account_when_the_email_is_registered_with_another_case', async () => {
    // Arrange
    const accounts = new AccountsTestAPI().givenARegisteredPlayer(ANA);

    // Act
    await accounts.whenSomeoneRegisters({ ...ANA, username: 'another', email: 'ANA@example.com' });

    // Assert
    accounts.thenItIsRefusedBecause('the email is taken').thenNoAccountIsCreated();
  });

  it('should_refuse_the_account_when_the_username_is_taken_with_another_case', async () => {
    // Arrange
    const accounts = new AccountsTestAPI().givenARegisteredPlayer(ANA);

    // Act
    await accounts.whenSomeoneRegisters({ ...ANA, username: 'ANA_99', email: 'other@example.com' });

    // Assert
    accounts.thenItIsRefusedBecause('the username is taken').thenNoAccountIsCreated();
  });

  it.each([
    { field: 'username', account: { ...ANA, username: 'a b' } },
    { field: 'email', account: { ...ANA, email: 'not an email' } },
    { field: 'password', account: { ...ANA, password: 'short' } },
  ] as const)(
    'should_refuse_the_account_and_store_nothing_when_it_breaks_the_rules_of_the_$field',
    async ({ field, account }) => {
      // Arrange
      const accounts = new AccountsTestAPI();

      // Act
      await accounts.whenSomeoneRegisters(account);

      // Assert
      accounts.thenItIsRefusedForIts(field).thenNoAccountIsCreated();
    },
  );

  it('should_sign_the_player_in_when_the_credentials_are_right', async () => {
    // Arrange
    const accounts = new AccountsTestAPI().givenARegisteredPlayer(ANA);

    // Act
    await accounts.whenSomeoneLogsIn('ana@example.com', 'a strong password');

    // Assert
    accounts
      .thenTheySignInAs('id-of-Ana_99', 'Ana_99')
      .thenTheirTokenSaysTheyAre('Ana_99', 'player');
  });

  it('should_give_an_admin_a_token_of_an_admin_when_an_admin_logs_in', async () => {
    // Arrange
    const accounts = new AccountsTestAPI().givenARegisteredAdmin(ANA);

    // Act
    await accounts.whenSomeoneLogsIn('ana@example.com', 'a strong password');

    // Assert
    accounts.thenTheirTokenSaysTheyAre('Ana_99', 'admin');
  });

  it('should_sign_the_player_in_when_the_email_has_another_case_and_padding', async () => {
    // Arrange
    const accounts = new AccountsTestAPI().givenARegisteredPlayer(ANA);

    // Act
    await accounts.whenSomeoneLogsIn('  ANA@Example.com ', 'a strong password');

    // Assert
    accounts.thenTheySignInAs('id-of-Ana_99', 'Ana_99');
  });

  it.each([
    { problem: 'the_password_is_wrong', email: 'ana@example.com', password: 'another password' },
    {
      problem: 'the_email_is_not_registered',
      email: 'nobody@example.com',
      password: 'a strong password',
    },
    {
      problem: 'the_password_is_shorter_than_a_new_one_may_be',
      email: 'ana@example.com',
      password: 'short',
    },
  ])('should_refuse_the_login_the_same_way_when_$problem', async ({ email, password }) => {
    // Arrange
    const accounts = new AccountsTestAPI().givenARegisteredPlayer(ANA);

    // Act
    await accounts.whenSomeoneLogsIn(email, password);

    // Assert
    accounts.thenItIsRefusedBecause('the credentials are wrong');
  });

  it('should_refuse_the_login_as_invalid_data_when_the_email_is_malformed', async () => {
    // Arrange
    const accounts = new AccountsTestAPI().givenARegisteredPlayer(ANA);

    // Act
    await accounts.whenSomeoneLogsIn('not an email', 'a strong password');

    // Assert
    accounts.thenItIsRefusedForIts('email');
  });

  it('should_make_the_player_an_admin_when_an_operator_promotes_it', async () => {
    // Arrange
    const accounts = new AccountsTestAPI().givenARegisteredPlayer(ANA);

    // Act
    await accounts.whenAnOperatorSetsTheRoleOf('ana@example.com', 'admin');

    // Assert
    accounts.thenTheStoredAccountIs({
      username: 'Ana_99',
      email: 'ana@example.com',
      role: 'admin',
    });
  });

  it('should_make_the_admin_a_player_when_an_operator_demotes_it', async () => {
    // Arrange
    const accounts = new AccountsTestAPI().givenARegisteredAdmin(ANA);

    // Act
    await accounts.whenAnOperatorSetsTheRoleOf('ana@example.com', 'player');

    // Assert
    accounts.thenTheStoredAccountIs({
      username: 'Ana_99',
      email: 'ana@example.com',
      role: 'player',
    });
  });

  it('should_find_the_user_when_the_email_differs_in_case_and_spaces', async () => {
    // Arrange
    const accounts = new AccountsTestAPI().givenARegisteredPlayer(ANA);

    // Act
    await accounts.whenAnOperatorSetsTheRoleOf('  ANA@example.com ', 'admin');

    // Assert
    accounts.thenTheStoredAccountIs({
      username: 'Ana_99',
      email: 'ana@example.com',
      role: 'admin',
    });
  });

  it('should_refuse_the_change_when_no_user_has_the_email', async () => {
    // Arrange
    const accounts = new AccountsTestAPI().givenARegisteredPlayer(ANA);

    // Act
    await accounts.whenAnOperatorSetsTheRoleOf('nobody@example.com', 'admin');

    // Assert
    accounts.thenItIsRefusedBecause('no user has that email');
  });

  it('should_refuse_the_change_and_keep_the_role_when_the_role_is_unknown', async () => {
    // Arrange
    const accounts = new AccountsTestAPI().givenARegisteredPlayer(ANA);

    // Act
    await accounts.whenAnOperatorSetsTheRoleOf('ana@example.com', 'superuser');

    // Assert
    accounts
      .thenItIsRefusedForIts('role')
      .thenTheStoredAccountIs({ username: 'Ana_99', email: 'ana@example.com', role: 'player' });
  });

  it('should_refuse_the_change_when_the_email_is_malformed', async () => {
    // Arrange
    const accounts = new AccountsTestAPI().givenARegisteredPlayer(ANA);

    // Act
    await accounts.whenAnOperatorSetsTheRoleOf('not an email', 'admin');

    // Assert
    accounts.thenItIsRefusedForIts('email');
  });
});
