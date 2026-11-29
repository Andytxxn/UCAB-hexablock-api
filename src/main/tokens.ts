// Injection tokens for the output ports. TypeScript interfaces vanish at run time, so NestJS needs a
// concrete value to bind each port to its adapter.
export const DATABASE_CONNECTION = Symbol('DATABASE_CONNECTION');
export const USER_REPOSITORY = Symbol('USER_REPOSITORY');
export const PASSWORD_HASHER = Symbol('PASSWORD_HASHER');
export const TOKEN_SERVICE = Symbol('TOKEN_SERVICE');
export const ID_GENERATOR = Symbol('ID_GENERATOR');
export const CLOCK = Symbol('CLOCK');
export const TOKEN_VERIFIER = Symbol('TOKEN_VERIFIER');
export const GAME_CATALOG = Symbol('GAME_CATALOG');
export const PROGRESS_REPOSITORY = Symbol('PROGRESS_REPOSITORY');
export const LEADERBOARD_QUERY = Symbol('LEADERBOARD_QUERY');
export const LEVEL_REPOSITORY = Symbol('LEVEL_REPOSITORY');
