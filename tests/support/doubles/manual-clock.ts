import { IClock } from '../../../src/application/ports/out/clock.port';

/** A clock that only moves when the test moves it. */
export class ManualClock implements IClock {
  private current: number;

  constructor(start: Date = new Date('2026-11-28T10:00:00.000Z')) {
    this.current = start.getTime();
  }

  now(): Date {
    return new Date(this.current);
  }

  advance(milliseconds: number): void {
    this.current += milliseconds;
  }
}
