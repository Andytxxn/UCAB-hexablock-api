import { parseSetRoleArgs } from '../../src/main/cli/set-role-args';

describe('Set-role command: its arguments', () => {
  it('should_return_email_and_role_when_both_are_given', () => {
    // Arrange
    const args = ['ada@example.com', 'admin'];

    // Act
    const parsed = parseSetRoleArgs(args);

    // Assert
    expect(parsed).toEqual({ email: 'ada@example.com', role: 'admin' });
  });

  it.each([
    ['no argument is given', []],
    ['the role is missing', ['ada@example.com']],
    ['there are extra arguments', ['ada@example.com', 'admin', 'now']],
  ])('should_throw_the_usage_when_%s', (_condition, args) => {
    // Arrange
    const given = args;

    // Act
    const parse = () => parseSetRoleArgs(given);

    // Assert
    expect(parse).toThrow('Usage: npm run user:set-role -- <email> <admin|player>');
  });
});
