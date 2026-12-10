import { IClock } from '../../../src/application/ports/out/clock.port';

export class FixedClock implements IClock {
  constructor(private readonly instant: Date = new Date('2026-11-28T10:00:00.000Z')) {}

  now(): Date {
    return new Date(this.instant);
  }
}
