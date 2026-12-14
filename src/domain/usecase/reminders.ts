/** Reminder use cases (Android v1.0 §6.4 as amended by v1.1 L10/L12, v1.3 ALIGNMENT #8/#9). */
import { DAY_MS, fromLocal } from '../../core/zone';
import type { Payment } from '../model/finance';
import type { Attachment } from '../model/attachment';
import type { Reminder } from '../model/reminder';
import { detachPhotos } from '../photos/ownership';
import { nextOccurrence } from '../schedule/nextOccurrence';
import { catchUp, onceRule } from './catchUp';
import { materializeDue } from './materializeDue';
import type { UseCaseDeps } from './ports';

export type SaveResult = { readonly ok: true; readonly id: number } | { readonly ok: false; readonly error: 'ONCE_IN_PAST' };

/** What an undo of DeleteReminder needs (L10); `photos` are its detached photo rows (AT07–AT08). */
export interface DeletedReminder {
  readonly reminder: Reminder; readonly unpaid: readonly Payment[]; readonly photos: readonly Attachment[];
}

const nextFrom = (d: UseCaseDeps, r: Reminder) => nextOccurrence(r.recurrence, r.time, d.clock.now(), d.clock.zone);

async function store(d: UseCaseDeps, r: Reminder): Promise<void> {
  await d.repos.reminders.save({ ...r, updatedAt: d.clock.now() });
  await d.notify.sync();
}

async function deleteUnpaid(d: UseCaseDeps, reminderId: number): Promise<Payment[]> {
  const unpaid = (await d.repos.payments.forReminder(reminderId)).filter((p) => p.status === 'UNPAID');
  for (const p of unpaid) await d.repos.payments.delete(p.id);
  return unpaid;
}

/** Save new / edit. Past Once: rejected, or if financial saved disabled with its UNPAID row. A
 *  completed financial reminder (disabled, no next) stays so. Finance off → UNPAID rows deleted (L12). */
export async function saveReminder(d: UseCaseDeps, input: Reminder): Promise<SaveResult> {
  const now = d.clock.now();
  const old = input.id === 0 ? null : await d.repos.reminders.get(input.id);
  const completed = old !== null && old.finance !== null && !old.enabled && old.nextTriggerAt === null;
  const next = nextFrom(d, input);
  const pastOnce = next === null && input.recurrence.kind === 'ONCE' ? input.recurrence.date : null;
  if (next === null && !completed && (input.finance === null || pastOnce === null)) {
    return { ok: false, error: 'ONCE_IN_PAST' };
  }
  const base = { ...input, snoozedUntil: null, createdAt: old?.createdAt ?? now, updatedAt: now };
  const r: Reminder = completed
    ? { ...base, enabled: false, nextTriggerAt: null }
    : { ...base, enabled: next !== null, nextTriggerAt: next };
  const id = await d.repos.transaction(async () => {
    const saved = await d.repos.reminders.save(r);
    if (old?.finance && !input.finance) await deleteUnpaid(d, saved);
    if (!completed && pastOnce !== null) {
      const dueAt = fromLocal(pastOnce, input.time.hour, input.time.minute, d.clock.zone);
      await materializeDue(d.repos, { ...r, id: saved }, dueAt, d.clock.zone);
    }
    return saved;
  });
  await d.notify.sync();
  return { ok: true, id };
}

/** Disable: snooze cleared, next kept for display. Enable: next(rule, now); a past Once stays off → false. */
export async function setEnabled(d: UseCaseDeps, id: number, enabled: boolean): Promise<boolean> {
  const r = await d.repos.reminders.get(id);
  if (!r) return false;
  const next = enabled ? nextFrom(d, r) : r.nextTriggerAt;
  if (enabled && next === null) return false;
  await store(d, { ...r, enabled, nextTriggerAt: next, snoozedUntil: null });
  return true;
}

/** L10: delete the reminder and its UNPAID rows in one transaction; PAID rows stay. */
export async function deleteReminder(d: UseCaseDeps, id: number): Promise<DeletedReminder | null> {
  const reminder = await d.repos.reminders.get(id);
  if (!reminder) return null;
  const { unpaid, photos } = await d.repos.transaction(async () => {
    const rows = await deleteUnpaid(d, id);
    const detached = await detachPhotos(d.repos.attachments, { type: 'REMINDER', id });
    await d.repos.reminders.delete(id);
    return { unpaid: rows, photos: detached };
  });
  await d.notify.sync();
  return { reminder, unpaid, photos };
}

/** Undo of delete: same id, UNPAID rows back; an enabled reminder is recomputed as in Enable. */
export async function restoreReminder(d: UseCaseDeps, { reminder, unpaid }: DeletedReminder): Promise<void> {
  const recompute = reminder.enabled && reminder.nextTriggerAt !== null;
  const next = recompute ? nextFrom(d, reminder) : reminder.nextTriggerAt;
  const r = onceRule({ ...reminder, nextTriggerAt: next });
  await d.repos.transaction(async () => {
    await d.repos.reminders.restore({ ...r, updatedAt: d.clock.now() });
    for (const p of unpaid) await d.repos.payments.restore(p);
  });
  await d.notify.sync();
}

/** Snooze to `target`, only `now < target ≤ now + 24 h`; always enables (v1.3 ALIGNMENT #9). */
export async function snooze(d: UseCaseDeps, id: number, target: number): Promise<boolean> {
  const now = d.clock.now();
  const r = await d.repos.reminders.get(id);
  if (!r || target <= now || target > now + DAY_MS) return false;
  await store(d, { ...r, enabled: true, snoozedUntil: target });
  return true;
}

/** Dismiss: Android computed nothing (done at fire time); on iOS fire time is catch-up. */
export function dismiss(d: UseCaseDeps): Promise<void> {
  return catchUp(d);
}
