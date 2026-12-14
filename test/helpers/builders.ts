/** Test builders for domain records. */
import type { Finance, Payment } from '../../src/domain/model/finance';
import type { Reminder } from '../../src/domain/model/reminder';

export const reminder = (over: Partial<Reminder> = {}): Reminder => ({
  id: 7, title: 'اجاره', description: '', time: { hour: 9, minute: 30 },
  recurrence: { kind: 'ONCE', date: 20_400 }, enabled: true, nextTriggerAt: 1_700_000_000_000,
  snoozedUntil: null, soundEnabled: false, preNoticeEnabled: true, finance: null,
  preNoticeSentFor: null, completedAt: null, createdAt: 1, updatedAt: 2, ...over,
});

export const finance = (over: Partial<Finance>): Finance => ({
  category: 'GENERAL', amount: 999_999_999_999, bank: '', installmentTotal: null,
  installmentsPaidBefore: 0, checkDirection: null, checkNumber: '', sayadId: '', counterparty: '', ...over,
});

export const payment = (over: Partial<Payment> = {}): Payment => ({
  id: 3, reminderId: 7, dueAt: 1_700_000_000_000, dueEpochDay: 20_400, status: 'UNPAID', paidAt: null,
  title: 'قسط', category: 'INSTALLMENT', checkDirection: null, amount: 1_500_000, installmentNumber: 2,
  installmentTotal: 12, bank: 'ملت', checkNumber: '', sayadId: '', counterparty: '', frequency: 'MONTHLY', ...over,
});

