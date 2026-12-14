import { effectiveTrigger } from './effectiveTrigger';

describe('effectiveTrigger', () => {
  it.each([
    [null, null, null],
    [100, null, 100],
    [null, 50, 50],
    [100, 50, 50],
    [50, 100, 50],
    [70, 70, 70],
  ])('next %p, snooze %p → %p', (nextTriggerAt, snoozedUntil, expected) => {
    expect(effectiveTrigger({ nextTriggerAt, snoozedUntil })).toBe(expected);
  });
});
