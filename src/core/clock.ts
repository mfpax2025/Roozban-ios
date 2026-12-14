/**
 * The only place that reads the device time. Everything else receives a Clock.
 * `zone` is an IANA time zone, read once at start and again on every app activation.
 */
export interface Clock {
  /** Epoch milliseconds. */
  now(): number;
  readonly zone: string;
}

export interface SystemClock extends Clock {
  /** Re-reads the device time zone (call on app activation). */
  refreshZone(): void;
}

export interface FixedClock extends Clock {
  set(millis: number): void;
  advance(millis: number): void;
}

function deviceZone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone;
}

export function createSystemClock(readZone: () => string = deviceZone): SystemClock {
  let zone = readZone();
  return {
    now: () => Date.now(),
    get zone() {
      return zone;
    },
    refreshZone() {
      zone = readZone();
    },
  };
}

/** A clock that only moves when told to — for tests and fixtures. */
export function createFixedClock(millis: number, zone = 'Asia/Tehran'): FixedClock {
  let current = millis;
  return {
    now: () => current,
    zone,
    set(next) {
      current = next;
    },
    advance(delta) {
      current += delta;
    },
  };
}
