/** Notification plan (TECHNICAL-iOS §7.1, pure): what should be pending right now; ≤ 60 requests. */
import { DAY_MS } from '../core/zone';
import { preNotice } from '../domain/finance/preNoticeRule';
import type { Payment } from '../domain/model/finance';
import type { Reminder } from '../domain/model/reminder';
import type { Settings } from '../domain/model/settings';
import { nextOccurrence } from '../domain/schedule/nextOccurrence';
import { dueBody, keepAliveTexts, noticeTexts, snoozeBody } from './texts';

export type NotifyKind = 'due' | 'snooze' | 'notice' | 'keepalive';
export type Category = 'alarm' | 'alarm_fin' | 'alarm_fin_received';
export interface PlannedNotification {
  readonly identifier: string; readonly kind: NotifyKind; readonly reminderId: number | null; readonly time: number;
  readonly title: string; readonly body: string; readonly sound: boolean; readonly category: Category | null;
}

export const MAX_PENDING = 60; // 59 items + one keep-alive
const PER_REMINDER = 30;
const SNOOZE_GAP = 60_000;
/** Horizon (BACKLOG iOS-11): keeps NW02 true for fixture F; every sync rolls the window on. */
export const HORIZON_DAYS = 60;
const ORDER: Record<NotifyKind, number> = { snooze: 0, due: 1, notice: 2, keepalive: 3 };

function category(r: Reminder): Category {
  if (!r.finance) return 'alarm';
  return r.finance.category === 'CHECK' && r.finance.checkDirection === 'RECEIVED' ? 'alarm_fin_received' : 'alarm_fin';
}

/** The pending occurrence and the following ones: ≤ 30, inside the horizon, Once end and installment total kept. */
function dueTimes(r: Reminder, payments: readonly Payment[], now: number, zone: string): number[] {
  const f = r.finance;
  const total = f?.category === 'INSTALLMENT' ? f.installmentTotal : null;
  const rows = payments.filter((p) => p.reminderId === r.id).length;
  const limit = total === null ? PER_REMINDER : Math.min(PER_REMINDER, total - f!.installmentsPaidBefore - rows);
  const times: number[] = [];
  for (let at = r.nextTriggerAt; at !== null && at <= now + HORIZON_DAYS * DAY_MS && times.length < limit;) {
    if (at > now) times.push(at);
    at = nextOccurrence(r.recurrence, r.time, at, zone);
  }
  return times;
}

function request(kind: NotifyKind, r: Reminder | null, time: number, texts: { title: string; body: string }) {
  const alarm = r !== null && (kind === 'due' || kind === 'snooze');
  const identifier = r === null ? `${kind}:${time}` : `${kind}:${r.id}:${time}`;
  const extra = { sound: alarm ? r.soundEnabled : true, category: alarm ? category(r) : null };
  return { identifier, kind, reminderId: r?.id ?? null, time, ...texts, ...extra } satisfies PlannedNotification;
}

function candidates(r: Reminder, payments: readonly Payment[], s: Settings, now: number, zone: string) {
  if (!r.enabled || r.completedAt !== null) return [];
  const snoozed = r.snoozedUntil !== null && r.snoozedUntil > now ? r.snoozedUntil : null;
  const out = snoozed === null ? [] : [request('snooze', r, snoozed, { title: r.title, body: snoozeBody(snoozed, zone) })];
  for (const at of dueTimes(r, payments, now, zone)) {
    if (snoozed === null || Math.abs(at - snoozed) > SNOOZE_GAP) {
      out.push(request('due', r, at, { title: r.title, body: dueBody(r, at, zone) }));
    }
    const n = preNotice(r, s.preNoticeEnabled, now, zone, at);
    if (n) out.push(request('notice', r, n.at, noticeTexts(r, at, n.received, zone)));
  }
  return out;
}

const compare = (a: PlannedNotification, b: PlannedNotification) =>
  a.time - b.time || ORDER[a.kind] - ORDER[b.kind] || (a.reminderId ?? 0) - (b.reminderId ?? 0);

/** Sorted by time, kind (snooze < due < notice), reminder; first 59, then a keep-alive if more exist. */
export function planNotifications(
  reminders: readonly Reminder[], payments: readonly Payment[], s: Settings, now: number, zone: string,
): PlannedNotification[] {
  const all = reminders.flatMap((r) => candidates(r, payments, s, now, zone)).sort(compare);
  if (all.length < MAX_PENDING) return all;
  const kept = all.slice(0, MAX_PENDING - 1);
  return [...kept, request('keepalive', null, kept.at(-1)!.time + 60_000, keepAliveTexts())];
}
