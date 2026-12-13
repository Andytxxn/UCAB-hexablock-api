import { AuthResult } from './auth-result';

export interface LoginCommand {
  email: string;
  password: string;
}

export interface ILoginUseCase {
  execute(command: LoginCommand): Promise<AuthResult>;
}
