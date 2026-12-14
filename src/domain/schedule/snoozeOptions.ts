/** Snooze targets (Android v1.2 §5.1, v1.3 §6: the note comes from one source and carries its time), pure. */
import { DAY_MS, fromLocal, toLocal } from '../../core/zone';
import { SNOOZE_MINUTES } from '../model/settings';

/** Equal: the regular ring is at the same time (they ring once). Earlier: it rings before the target. */
export type SnoozeNote = { readonly kind: 'EQUAL' | 'EARLIER'; readonly at: number };

/** `day`: 0 = today, 1 = tomorrow (local days from now) — «تعویق تا ساعت …» / «تعویق تا فردا، …». */
export interface SnoozeTarget { readonly at: number; readonly day: number; readonly note: SnoozeNote | null }

/** `originalAt`: ring time of the alarm being snoozed (a missed alarm: its due time); null hides W1. */
export interface SnoozeContext {
  readonly now: number; readonly zone: string; readonly originalAt: number | null; readonly nextRegular: number | null;
}

export function target(c: SnoozeContext, at: number): SnoozeTarget {
  const day = toLocal(at, c.zone).epochDay - toLocal(c.now, c.zone).epochDay;
  const n = c.nextRegular;
  const note: SnoozeNote | null = n === null || at < n ? null : { kind: at === n ? 'EQUAL' : 'EARLIER', at: n };
  return { at, day, note };
}

/** The ten presets, `now + minutes`. */
export const presets = (c: SnoozeContext) =>
  SNOOZE_MINUTES.map((minutes) => ({ minutes, ...target(c, c.now + minutes * 60_000) }));

/** «فردا همین ساعت» (W1): originalAt's day + 1 at its time; null (hidden) if not after now. */
export function tomorrowSameTime(c: SnoozeContext): SnoozeTarget | null {
  if (c.originalAt === null) return null;
  const o = toLocal(c.originalAt, c.zone);
  const at = fromLocal(o.epochDay + 1, o.hour, o.minute, c.zone);
  return at > c.now && at <= c.now + DAY_MS ? target(c, at) : null; // now < target ≤ now + 24 h
}

/** Custom duration 5 … 1440 min: 0 → INVALID (confirm disabled), > 24 h → TOO_LONG («حداکثر ۲۴ ساعت»). */
export function afterDuration(c: SnoozeContext, hours: number, minutes: number): SnoozeTarget | 'INVALID' | 'TOO_LONG' {
  const total = hours * 60 + minutes;
  return total <= 0 ? 'INVALID' : total > 1440 ? 'TOO_LONG' : target(c, c.now + total * 60_000);
}

/** Custom time: today at that time, or tomorrow if that is not after now. */
export function atTime(c: SnoozeContext, hour: number, minute: number): SnoozeTarget {
  const today = toLocal(c.now, c.zone).epochDay;
  const at = fromLocal(today, hour, minute, c.zone);
  return target(c, at > c.now ? at : fromLocal(today + 1, hour, minute, c.zone));
}
