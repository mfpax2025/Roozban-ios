/** MaterializeDue — ledger L01, L03, L04 (Android v1.1 §4.1 as changed by v1.6 §5). */
import { toLocal } from '../../core/zone';
import type { Payment } from '../model/finance';
import type { Reminder } from '../model/reminder';
import type { Repositories } from '../repositories';

export interface Materialized { readonly id: number | null; readonly last: boolean }

/**
 * Inserts the row for `dueAt` (UNPAID, or PAID at `paidAt` on the due-today pay path) unless that
 * local day already has one (insert-or-ignore). Snapshot: title, finance facts, frequency (v1.3 §9.3).
 * Installment number = paidBefore + rows so far + 1. `last` = the installment total is reached, so
 * the caller sets `nextTriggerAt = null` (enabled stays true, v1.6 L04). `id` = the new row or null.
 */
export async function materializeDue(
  repos: Repositories, r: Reminder, dueAt: number, zone: string, paidAt: number | null = null,
): Promise<Materialized> {
  const f = r.finance;
  if (!f) return { id: null, last: false };
  const rows = await repos.payments.forReminder(r.id);
  const dueEpochDay = toLocal(dueAt, zone).epochDay;
  if (rows.some((p) => p.dueEpochDay === dueEpochDay)) return { id: null, last: false };
  const installment = f.category === 'INSTALLMENT';
  const total = installment ? f.installmentTotal : null;
  const number = f.installmentsPaidBefore + rows.length + 1;
  if (total !== null && number > total) return { id: null, last: true };
  const status = paidAt === null ? 'UNPAID' : 'PAID';
  const row: Payment = {
    id: 0, reminderId: r.id, dueAt, dueEpochDay, status, paidAt, title: r.title,
    category: f.category, checkDirection: f.checkDirection, amount: f.amount, bank: f.bank,
    installmentNumber: installment ? number : null, installmentTotal: total, checkNumber: f.checkNumber,
    sayadId: f.sayadId, counterparty: f.counterparty, frequency: r.recurrence.kind,
  };
  const id = await repos.payments.save(row);
  return { id, last: total !== null && number === total };
}
