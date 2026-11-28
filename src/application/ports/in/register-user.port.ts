import { AuthResult } from './auth-result';

export interface RegisterUserCommand {
  username: string;
  email: string;
  password: string;
}

export interface IRegisterUserUseCase {
  execute(command: RegisterUserCommand): Promise<AuthResult>;
}
