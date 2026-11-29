import { InvalidLevelError } from './level-errors';
import { toLevelNumber } from './level-number';

describe('toLevelNumber', () => {
  it.each([1, 15, 1000])('should_return_the_number_when_it_is_an_integer_from_1 (%d)', (value) => {
    // Arrange
    const requested = value;

    // Act
    const number = toLevelNumber(requested);

    // Assert
    expect(number).toBe(value);
  });

  it.each([0, -1, 1.5, Number.NaN])('should_throw_invalid_level_when_number_is_%d', (value) => {
    // Arrange
    const requested = value;

    // Act
    const convert = () => toLevelNumber(requested);

    // Assert
    expect(convert).toThrow(InvalidLevelError);
  });
});
