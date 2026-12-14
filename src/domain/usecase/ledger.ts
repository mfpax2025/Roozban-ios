/** Ledger use cases: Android v1.1 L05, L07, L09, L14 as amended by v1.2 §7.1 (no paying early,
 *  ALIGNMENT #15), v1.3 §8 (OR02), v1.4 §10 L2 (UN01) and v1.6 §5 (finished loans). */
import { completionState } from '../finance/installmentCompletion';
import { isReminderPayable } from '../finance/payability';
import type { Payment } from '../model/finance';
import type { Reminder } from '../model/reminder';
import { movePhotos } from '../photos/ownership';
import { nextOccurrence } from '../schedule/nextOccurrence';
import { onceRule } from './catchUp';
import { materializeDue } from './materializeDue';
import type { UseCaseDeps } from './ports';

/** What a pay did, for its undo. `finishedLoan` = IN_PROGRESS → AWAITING_CONFIRMATION (v1.6 §5). */
export interface PayResult {
  readonly paymentId: number;
  readonly path: 'ROW' | 'DUE_TODAY';
  readonly finishedLoan: boolean;
}

export type LedgerResult = 'OK' | 'REMINDER_GONE' | 'NOT_FOUND';

/** AT04/AT05: a Once reminder's photos follow its payment (pay) and come back (undo). */
async function photosOf(d: UseCaseDeps, r: Reminder, paymentId: number, toPayment: boolean): Promise<void> {
  if (r.recurrence.kind !== 'ONCE') return;
  const [rem, pay] = [{ type: 'REMINDER', id: r.id }, { type: 'PAYMENT', id: paymentId }] as const;
  await (toPayment ? movePhotos(d.repos.attachments, rem, pay) : movePhotos(d.repos.attachments, pay, rem));
}

const stateOf = async (d: UseCaseDeps, r: Reminder | null) =>
  r ? completionState(r, await d.repos.payments.forReminder(r.id)) : null;

/** One transaction; `sync()` only when something changed (result not null). */
async function write<T>(d: UseCaseDeps, work: () => Promise<T | null>): Promise<T | null> {
  const result = await d.repos.transaction(work);
  if (result !== null) await d.notify.sync();
  return result;
}

function pay(
  d: UseCaseDeps, reminderId: number, path: PayResult['path'], work: (r: Reminder | null) => Promise<number | null>,
): Promise<PayResult | null> {
  return write(d, async () => {
    const r = await d.repos.reminders.get(reminderId);
    const before = await stateOf(d, r);
    const paymentId = await work(r);
    if (paymentId === null) return null;
    if (r) await photosOf(d, r, paymentId, true);
    const finishedLoan = before === 'IN_PROGRESS' && (await stateOf(d, r)) === 'AWAITING_CONFIRMATION';
    return { paymentId, path, finishedLoan };
  });
}

/** L05: an UNPAID row (Home card, alarm, notification) → PAID at now. */
export async function markPaid(d: UseCaseDeps, paymentId: number): Promise<PayResult | null> {
  const p = await d.repos.payments.get(paymentId);
  if (p?.status !== 'UNPAID') return null;
  return pay(d, p.reminderId, 'ROW', async () => {
    await d.repos.payments.save({ ...p, status: 'PAID', paidAt: d.clock.now() });
    return p.id;
  });
}

/** L14: Paid from the alarm pays the latest UNPAID row due by now; none → no-op. */
export async function payLatestDue(d: UseCaseDeps, reminderId: number): Promise<PayResult | null> {
  const now = d.clock.now();
  const due = (await d.repos.payments.forReminder(reminderId)).filter((p) => p.status === 'UNPAID' && p.dueAt <= now);
  const latest = due.reduce<Payment | null>((a, p) => (a === null || p.dueAt >= a.dueAt ? p : a), null);
  return latest ? markPaid(d, latest.id) : null;
}

/** Due-today pay path (v1.1 L06 limited by v1.2 §7.1): a financial, enabled reminder whose next is
 *  today gets a PAID row for that occurrence and advances (null for Once / last installment). */
export function payDueToday(d: UseCaseDeps, reminderId: number): Promise<PayResult | null> {
  const now = d.clock.now();
  const zone = d.clock.zone;
  return pay(d, reminderId, 'DUE_TODAY', async (r) => {
    if (!r || r.nextTriggerAt === null || !isReminderPayable(r, now, zone)) return null;
    const dueAt = r.nextTriggerAt;
    const { id, last } = await materializeDue(d.repos, r, dueAt, zone, now);
    if (id === null) return null;
    const next = last ? null : nextOccurrence(r.recurrence, r.time, dueAt, zone);
    await d.repos.reminders.save(onceRule({ ...r, nextTriggerAt: next, snoozedUntil: null, updatedAt: now }));
    return id;
  });
}

/** Snackbar undo of a pay (L07 / L08). Reminder deleted meanwhile → nothing changes (UN01). */
export async function undoPaid(d: UseCaseDeps, paid: PayResult): Promise<LedgerResult> {
  const p = await d.repos.payments.get(paid.paymentId);
  if (p?.status !== 'PAID') return 'NOT_FOUND';
  const r = await d.repos.reminders.get(p.reminderId);
  if (!r) return 'REMINDER_GONE';
  await write(d, async () => {
    await photosOf(d, r, p.id, false);
    if (paid.path === 'ROW') return d.repos.payments.save({ ...p, status: 'UNPAID', paidAt: null });
    await d.repos.payments.delete(p.id);
    return d.repos.reminders.save({ ...r, nextTriggerAt: p.dueAt, enabled: true, updatedAt: d.clock.now() });
  });
  return 'OK';
}

/** OR01–OR02: «علامت پرداخت‌نشده» is offered only for a PAID row whose reminder still exists. */
export async function canMarkUnpaid(d: UseCaseDeps, p: Payment): Promise<boolean> {
  return p.status === 'PAID' && (await d.repos.reminders.get(p.reminderId)) !== null;
}

/** L09 (archive): PAID → UNPAID (L07); with no paying early every PAID row is due ≤ today. */
export async function markUnpaid(d: UseCaseDeps, paymentId: number): Promise<LedgerResult> {
  const p = await d.repos.payments.get(paymentId);
  if (p?.status !== 'PAID') return 'NOT_FOUND';
  if (!(await canMarkUnpaid(d, p))) return 'REMINDER_GONE';
  await write(d, () => d.repos.payments.save({ ...p, status: 'UNPAID', paidAt: null }));
  return 'OK';
}

/** v1.6 §5: confirm a finished loan — completedAt = now, disabled, snooze cleared (alarms via sync). */
export async function completeInstallments(d: UseCaseDeps, reminderId: number): Promise<boolean> {
  const now = d.clock.now();
  const done = await write(d, async () => {
    const r = await d.repos.reminders.get(reminderId);
    if (!r || (await stateOf(d, r)) !== 'AWAITING_CONFIRMATION') return null;
    return d.repos.reminders.save({ ...r, completedAt: now, enabled: false, snoozedUntil: null, updatedAt: now });
  });
  return done !== null;
}

/** Undo of CompleteInstallments: back to AWAITING_CONFIRMATION. */
export async function undoCompleteInstallments(d: UseCaseDeps, reminderId: number): Promise<boolean> {
  const done = await write(d, async () => {
    const r = await d.repos.reminders.get(reminderId);
    if (!r || r.completedAt === null) return null;
    return d.repos.reminders.save({ ...r, completedAt: null, enabled: true, updatedAt: d.clock.now() });
  });
  return done !== null;
}
