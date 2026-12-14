/** Payability (Android v1.2 §7.1, v1.3 ALIGNMENT #15): no paying early — Paid only from the due day. */
import { toLocal } from '../../core/zone';
import type { Payment } from '../model/finance';
import type { Reminder } from '../model/reminder';

/** An UNPAID row whose local due day is today or earlier. */
export function isRowPayable(row: Pick<Payment, 'status' | 'dueEpochDay'>, now: number, zone: string): boolean {
  return row.status === 'UNPAID' && row.dueEpochDay <= toLocal(now, zone).epochDay;
}

/** A financial, enabled reminder whose next occurrence is today (Paid before the alarm on the due day). */
export function isReminderPayable(
  r: Pick<Reminder, 'finance' | 'enabled' | 'nextTriggerAt'>, now: number, zone: string,
): boolean {
  if (!r.finance || !r.enabled || r.nextTriggerAt === null) return false;
  return toLocal(r.nextTriggerAt, zone).epochDay === toLocal(now, zone).epochDay;
}
