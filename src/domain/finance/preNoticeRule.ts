/** Day-before notice (Android v1.1 §5.1, v1.2 §7.2 per-item + master switch, v1.3 ALIGNMENT #14). */
import { fromLocal, toLocal } from '../../core/zone';
import type { Reminder } from '../model/reminder';

export interface PreNotice {
  readonly at: number;
  readonly dueAt: number;
  /** Received check: «فردا سررسید چک دریافتی: …» / «وصول شد» wording. */
  readonly received: boolean;
}

type NoticeReminder = Pick<
  Reminder, 'finance' | 'recurrence' | 'enabled' | 'nextTriggerAt' | 'preNoticeEnabled' | 'preNoticeSentFor'
>;

/** The same local wall-clock time one day before `dueAt`. */
export function noticeTime(dueAt: number, zone: string): number {
  const l = toLocal(dueAt, zone);
  return fromLocal(l.epochDay - 1, l.hour, l.minute, zone);
}

/** Financial, not daily, enabled, item switch and master switch on. */
function allowed(r: NoticeReminder, masterOn: boolean): boolean {
  return r.finance !== null && r.recurrence.kind !== 'DAILY' && r.enabled && r.preNoticeEnabled && masterOn;
}

function notice(r: NoticeReminder, dueAt: number, zone: string): PreNotice {
  const received = r.finance?.category === 'CHECK' && r.finance.checkDirection === 'RECEIVED';
  return { at: noticeTime(dueAt, zone), dueAt, received };
}

/**
 * Notice for the occurrence `dueAt` of `r` (default: its `nextTriggerAt`), or null. Needs `noticeAt > now`
 * and, for the pending occurrence, `preNoticeSentFor != nextTriggerAt`.
 */
export function preNotice(
  r: NoticeReminder, masterOn: boolean, now: number, zone: string, dueAt: number | null = r.nextTriggerAt,
): PreNotice | null {
  if (dueAt === null || !allowed(r, masterOn) || r.preNoticeSentFor === dueAt) return null;
  const n = notice(r, dueAt, zone);
  return n.at > now ? n : null;
}

/**
 * Catch-up (PN09): `noticeAt ≤ now < nextTriggerAt`, not yet sent, and the notice's local date is
 * today — a "due tomorrow" notice is never shown on the due day itself (ALIGNMENT #14).
 */
export function catchUpNotice(r: NoticeReminder, masterOn: boolean, now: number, zone: string): PreNotice | null {
  const dueAt = r.nextTriggerAt;
  if (dueAt === null || !allowed(r, masterOn) || r.preNoticeSentFor === dueAt) return null;
  const n = notice(r, dueAt, zone);
  const today = toLocal(now, zone).epochDay === toLocal(n.at, zone).epochDay;
  return n.at <= now && now < dueAt && today ? n : null;
}
