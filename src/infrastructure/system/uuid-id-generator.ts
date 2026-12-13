import { randomUUID } from 'node:crypto';
import { IIdGenerator } from '../../application/ports/out/id-generator.port';

export class UuidIdGenerator implements IIdGenerator {
  next(): string {
    return randomUUID();
  }
}
