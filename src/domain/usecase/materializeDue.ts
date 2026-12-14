/** MaterializeDue — ledger L01, L03, L04 (Android v1.1 §4.1 as changed by v1.6 §5). */
import { toLocal } from '../../core/zone';
import type { Payment } from '../model/finance';
import type { Reminder } from '../model/reminder';
import type { Repositories } from '../repositories';

/**
 * Inserts the UNPAID row for `dueAt` unless that local day already has one (insert-or-ignore).
 * Installment number = paidBefore + rows so far + 1. Returns true when the installment total is
 * reached, so the caller sets `nextTriggerAt = null` (enabled stays true, v1.6 L04).
 */
export async function materializeDue(repos: Repositories, r: Reminder, dueAt: number, zone: string): Promise<boolean> {
  const f = r.finance;
  if (!f) return false;
  const rows = await repos.payments.forReminder(r.id);
  const dueEpochDay = toLocal(dueAt, zone).epochDay;
  if (rows.some((p) => p.dueEpochDay === dueEpochDay)) return false;
  const installment = f.category === 'INSTALLMENT';
  const total = installment ? f.installmentTotal : null;
  const number = f.installmentsPaidBefore + rows.length + 1;
  if (total !== null && number > total) return true;
  const row: Payment = {
    id: 0, reminderId: r.id, dueAt, dueEpochDay, status: 'UNPAID', paidAt: null, title: r.title,
    category: f.category, checkDirection: f.checkDirection, amount: f.amount, bank: f.bank,
    installmentNumber: installment ? number : null, installmentTotal: total, checkNumber: f.checkNumber,
    sayadId: f.sayadId, counterparty: f.counterparty, frequency: r.recurrence.kind,
  };
  await repos.payments.save(row);
  return total !== null && number === total;
}
