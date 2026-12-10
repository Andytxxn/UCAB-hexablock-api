import { IIdGenerator } from '../../../src/application/ports/out/id-generator.port';

export class SequentialIdGenerator implements IIdGenerator {
  private counter = 0;

  next(): string {
    this.counter += 1;
    return `user-${this.counter}`;
  }
}
