import { SystemClock } from './system-clock';

describe('SystemClock', () => {
  it('should_return_the_current_time_when_asked_for_now', () => {
    // Arrange
    const clock = new SystemClock();
    const before = Date.now();

    // Act
    const now = clock.now();

    // Assert
    expect(now.getTime()).toBeGreaterThanOrEqual(before);
    expect(now.getTime()).toBeLessThanOrEqual(Date.now());
  });
});
