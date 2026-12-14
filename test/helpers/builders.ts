/** Test builders for domain records. */
import type { Payment } from '../../src/domain/model/finance';

export const payment = (over: Partial<Payment> = {}): Payment => ({
  id: 3, reminderId: 7, dueAt: 1_700_000_000_000, dueEpochDay: 20_400, status: 'UNPAID', paidAt: null,
  title: 'قسط', category: 'INSTALLMENT', checkDirection: null, amount: 1_500_000, installmentNumber: 2,
  installmentTotal: 12, bank: 'ملت', checkNumber: '', sayadId: '', counterparty: '', frequency: 'MONTHLY', ...over,
});

