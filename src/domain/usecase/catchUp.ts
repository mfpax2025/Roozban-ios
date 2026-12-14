/** Catch-up (TECHNICAL-iOS §7.6): Android "Alarm fires" + L01–L04, L13, and the zone change of
 *  RescheduleAll (v1.3 ALIGNMENT #3). iOS runs no code at fire time. */
import { fromLocal, toLocal } from '../../core/zone';
import { noticeTime } from '../finance/preNoticeRule';
import type { Reminder } from '../model/reminder';
import type { Repositories } from '../repositories';
import { nextOccurrence } from '../schedule/nextOccurrence';
import { materializeDue } from './materializeDue';
import type { UseCaseDeps } from './ports';

/** Most missed financial occurrences turned into rows per reminder in one run (L13). */
export const MAX_CATCH_UP = 24;

/** "Once, no pending alarm" → disabled. */
export function onceRule(r: Reminder): Reminder {
  const idle = r.recurrence.kind === 'ONCE' && r.nextTriggerAt === null && r.snoozedUntil === null;
  return idle ? { ...r, enabled: false } : r;
}

/** Every occurrence ≤ now fires: a passed snooze is cleared (no row, L02); financial → one row each. */
async function fireMissed(repos: Repositories, r: Reminder, now: number, zone: string): Promise<Reminder> {
  const snoozedUntil = r.snoozedUntil !== null && r.snoozedUntil <= now ? null : r.snoozedUntil;
  let next = r.nextTriggerAt;
  for (let i = 0; next !== null && next <= now && i < MAX_CATCH_UP; i += 1) {
    if (!r.finance) {
      next = nextOccurrence(r.recurrence, r.time, now, zone);
      break;
    }
    const { last } = await materializeDue(repos, r, next, zone);
    next = last ? null : nextOccurrence(r.recurrence, r.time, next, zone);
  }
  return onceRule({ ...r, nextTriggerAt: next, snoozedUntil });
}

/** Zone change: wall-clock kept, snooze keeps its instant; financial keeps its pending local date. */
function rezone(r: Reminder, from: string, to: string, now: number): Reminder {
  if (r.nextTriggerAt === null) return r;
  if (!r.finance) return { ...r, nextTriggerAt: nextOccurrence(r.recurrence, r.time, now, to) };
  const local = toLocal(r.nextTriggerAt, from);
  const next = fromLocal(local.epochDay, local.hour, local.minute, to);
  const sent = r.preNoticeSentFor === r.nextTriggerAt ? next : r.preNoticeSentFor;
  return { ...r, nextTriggerAt: next, preNoticeSentFor: sent }; // a sent notice stays sent (ALIGNMENT #3)
}

/** iOS showed the scheduled notice at its time: the pending occurrence's notice counts as sent. */
function noticeSent(r: Reminder, now: number, zone: string): Reminder {
  const due = r.nextTriggerAt;
  return r.finance && due !== null && noticeTime(due, zone) <= now ? { ...r, preNoticeSentFor: due } : r;
}

export async function catchUp(d: UseCaseDeps): Promise<void> {
  const now = d.clock.now();
  const zone = d.clock.zone;
  const lastZone = d.settings.read().lastZone;
  const from = lastZone === '' ? zone : lastZone;
  for (const r of await d.repos.reminders.all()) {
    if (!r.enabled) continue;
    await d.repos.transaction(async () => {
      let next = noticeSent(await fireMissed(d.repos, r, now, from), now, from);
      if (from !== zone) next = noticeSent(await fireMissed(d.repos, rezone(next, from, zone, now), now, zone), now, zone);
      const same = next.nextTriggerAt === r.nextTriggerAt && next.snoozedUntil === r.snoozedUntil
        && next.preNoticeSentFor === r.preNoticeSentFor;
      if (!same || next.enabled !== r.enabled) await d.repos.reminders.save({ ...next, updatedAt: now });
    });
  }
  if (lastZone !== zone) d.settings.write('lastZone', zone);
  await d.notify.sync();
}
