/**
 * Local wall clock ↔ epoch millis for an IANA zone (TECHNICAL-iOS §4).
 * `Intl` supplies only the zone OFFSET at an instant; dates are epoch days, Jalali via core/jalali.
 */
import { type JalaliDate, type WeekDay, fromGregorian, toGregorian } from './jalali/jalali';

export const DAY_MS = 86_400_000;
const MINUTE_MS = 60_000;

/** Local date as days since 1970-01-01, plus the wall-clock hour and minute. */
export interface LocalDateTime { readonly epochDay: number; readonly hour: number; readonly minute: number }

const formatters = new Map<string, Intl.DateTimeFormat>();

function formatter(zone: string): Intl.DateTimeFormat {
  let f = formatters.get(zone);
  if (!f) {
    const n = 'numeric';
    const parts = { year: n, month: n, day: n, hour: n, minute: n, second: n } as const;
    f = new Intl.DateTimeFormat('en-US', { timeZone: zone, hourCycle: 'h23', ...parts });
    formatters.set(zone, f);
  }
  return f;
}

/** Offset of `zone` from UTC at instant `millis`, in milliseconds (Tehran = +3:30). */
export function offsetAt(zone: string, millis: number): number {
  const p: Record<string, number> = {};
  for (const part of formatter(zone).formatToParts(millis)) {
    if (part.type !== 'literal') p[part.type] = Number(part.value);
  }
  const wall = Date.UTC(p.year!, p.month! - 1, p.day!, p.hour! % 24, p.minute!, p.second!);
  return wall - Math.floor(millis / 1000) * 1000;
}

export function toLocal(millis: number, zone: string): LocalDateTime {
  const local = millis + offsetAt(zone, millis);
  const epochDay = Math.floor(local / DAY_MS);
  const minutes = Math.floor((local - epochDay * DAY_MS) / MINUTE_MS);
  return { epochDay, hour: Math.floor(minutes / 60), minute: minutes % 60 };
}

/**
 * Instant of a local wall-clock time. Like java.time `ZonedDateTime.of`: in an overlap the earlier
 * offset wins; a time in a gap moves forward by the gap length.
 */
export function fromLocal(epochDay: number, hour: number, minute: number, zone: string): number {
  const local = epochDay * DAY_MS + (hour * 60 + minute) * MINUTE_MS;
  const before = offsetAt(zone, local - DAY_MS);
  const after = offsetAt(zone, local + DAY_MS);
  const valid = [local - before, local - after].filter((t) => offsetAt(zone, t) === local - t);
  return valid.length > 0 ? Math.min(...valid) : local - before;
}

export function epochDayOf(date: JalaliDate): number {
  const g = toGregorian(date);
  return Date.UTC(g.year, g.month - 1, g.day) / DAY_MS;
}

export function jalaliOf(epochDay: number): JalaliDate {
  const d = new Date(epochDay * DAY_MS);
  return fromGregorian({ year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate() });
}

/** Weekday of an epoch day, Saturday = 0 (1970-01-01 was a Thursday). */
export function weekDayOf(epochDay: number): WeekDay {
  return (((epochDay + 5) % 7) + 7) % 7 as WeekDay;
}
