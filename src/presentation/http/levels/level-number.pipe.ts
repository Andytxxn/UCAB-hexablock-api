import { BadRequestException, PipeTransform } from '@nestjs/common';
import { MAX_STORED_INTEGER } from '../progress/dto/level-record.dto';

const DIGITS = /^\d+$/;

/**
 * Turns the `number` path segment into an integer. Only the shape and the storage limit are checked
 * here; the rule "from 1" lives in the domain, so it holds whatever the entry point.
 */
export class LevelNumberPipe implements PipeTransform<string, number> {
  transform(value: string): number {
    const number = Number(value);
    if (!DIGITS.test(value) || number > MAX_STORED_INTEGER) {
      throw new BadRequestException(
        `number must be an integer from 1 to ${MAX_STORED_INTEGER}, got "${value}"`,
      );
    }
    return number;
  }
}
