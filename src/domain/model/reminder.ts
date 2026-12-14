/** Reminder and its recurrence (Android v1.0 §6.1, v1.1 §3, v1.6 §3). Instants are epoch millis. */
import type { WeekDay } from '../../core/jalali/jalali';
import type { Finance } from './finance';

export { WEEK_DAY, type WeekDay } from '../../core/jalali/jalali';

/** Stored as the same strings as Android (`reminders.frequency`). */
export type Frequency = 'ONCE' | 'DAILY' | 'WEEKLY' | 'MONTHLY';

/** Wall-clock time, hour 0..23, minute 0..59, seconds = 0. */
export interface LocalTime { readonly hour: number; readonly minute: number }

/** Dates are local epoch days. Weekly and Monthly count from the moment they are saved. */
export type Recurrence =
  | { readonly kind: 'ONCE'; readonly date: number }
  | { readonly kind: 'DAILY'; readonly startDate: number }
  | { readonly kind: 'WEEKLY'; readonly days: ReadonlySet<WeekDay> }
  | { readonly kind: 'MONTHLY'; readonly dayOfMonth: number };

export interface Reminder {
  readonly id: number; // 0 = not saved yet.
  readonly title: string; // Trimmed, 1..60 chars.
  readonly description: string; // 0..500 chars.
  readonly time: LocalTime;
  readonly recurrence: Recurrence;
  readonly enabled: boolean;
  readonly nextTriggerAt: number | null; // Next regular occurrence; null = none.
  readonly snoozedUntil: number | null; // Pending snooze; null = not snoozed.
  readonly soundEnabled: boolean;
  readonly preNoticeEnabled: boolean; // Per-item day-before notice (v1.2 §7.2).
  readonly finance: Finance | null;
  readonly preNoticeSentFor: number | null;
  readonly completedAt: number | null; // Finished loan confirmed (v1.6 §4).
  readonly createdAt: number;
  readonly updatedAt: number;
}
