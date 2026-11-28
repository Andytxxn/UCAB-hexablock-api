// Injection tokens for the output ports. TypeScript interfaces vanish at run time, so NestJS needs a
// concrete value to bind each port to its adapter.
export const DATABASE_CONNECTION = Symbol('DATABASE_CONNECTION');
export const USER_REPOSITORY = Symbol('USER_REPOSITORY');
export const PASSWORD_HASHER = Symbol('PASSWORD_HASHER');
export const TOKEN_SERVICE = Symbol('TOKEN_SERVICE');
export const ID_GENERATOR = Symbol('ID_GENERATOR');
export const CLOCK = Symbol('CLOCK');
