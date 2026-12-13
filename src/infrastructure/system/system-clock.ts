import { IClock } from '../../application/ports/out/clock.port';

export class SystemClock implements IClock {
  now(): Date {
    return new Date();
  }
}
