/** Finished-loan rule (Android v1.6 §4): finished only when the total is reached and nothing is unpaid. */
import type { Payment } from '../model/finance';
import type { Reminder } from '../model/reminder';

export type CompletionState = 'NOT_APPLICABLE' | 'IN_PROGRESS' | 'AWAITING_CONFIRMATION' | 'CONFIRMED';

export function completionState(r: Reminder, rows: readonly Payment[]): CompletionState {
  const f = r.finance;
  if (f?.category !== 'INSTALLMENT' || f.installmentTotal === null) return 'NOT_APPLICABLE';
  if (r.completedAt !== null) return 'CONFIRMED';
  const own = rows.filter((p) => p.reminderId === r.id);
  const paid = own.filter((p) => p.status === 'PAID').length;
  const reached = f.installmentsPaidBefore + paid >= f.installmentTotal;
  return reached && !own.some((p) => p.status === 'UNPAID') ? 'AWAITING_CONFIRMATION' : 'IN_PROGRESS';
}
