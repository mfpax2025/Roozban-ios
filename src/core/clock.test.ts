import { createFixedClock, createSystemClock } from './clock';

describe('createSystemClock', () => {
  it('returns the device time in epoch millis', () => {
    jest.useFakeTimers({ now: 1_760_000_000_000 });
    try {
      expect(createSystemClock(() => 'Asia/Tehran').now()).toBe(1_760_000_000_000);
    } finally {
      jest.useRealTimers();
    }
  });

  it('reads the zone once and again only on refreshZone()', () => {
    const zones = ['Asia/Tehran', 'Europe/Berlin'];
    let reads = 0;
    const clock = createSystemClock(() => zones[Math.min(reads++, 1)]!);
    expect(clock.zone).toBe('Asia/Tehran');
    expect(clock.zone).toBe('Asia/Tehran');
    expect(reads).toBe(1);
    clock.refreshZone();
    expect(clock.zone).toBe('Europe/Berlin');
  });

  it('defaults to a non-empty IANA zone from the device', () => {
    expect(createSystemClock().zone.length).toBeGreaterThan(0);
  });
});

describe('createFixedClock', () => {
  it('stays still until set or advanced', () => {
    const clock = createFixedClock(1_000);
    expect(clock.now()).toBe(1_000);
    expect(clock.now()).toBe(1_000);
    clock.advance(350);
    expect(clock.now()).toBe(1_350);
    clock.set(42);
    expect(clock.now()).toBe(42);
  });

  it('defaults to Asia/Tehran and accepts another zone', () => {
    expect(createFixedClock(0).zone).toBe('Asia/Tehran');
    expect(createFixedClock(0, 'UTC').zone).toBe('UTC');
  });
});
