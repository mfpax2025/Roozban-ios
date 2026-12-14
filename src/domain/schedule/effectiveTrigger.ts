/** effectiveTrigger = min(snoozedUntil, nextTriggerAt), nulls ignored (Android v1.0 §6.4). */
import type { Reminder } from '../model/reminder';

export function effectiveTrigger(r: Pick<Reminder, 'nextTriggerAt' | 'snoozedUntil'>): number | null {
  if (r.nextTriggerAt === null) return r.snoozedUntil;
  if (r.snoozedUntil === null) return r.nextTriggerAt;
  return Math.min(r.nextTriggerAt, r.snoozedUntil);
}
