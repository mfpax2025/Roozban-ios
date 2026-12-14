/** Financial fields and the payment ledger row (Android v1.1 §3, v1.4 snapshot fields). */
import type { Frequency } from './reminder';

export type FinCategory = 'INSTALLMENT' | 'CHECK' | 'RENT' | 'GENERAL';
export type CheckDirection = 'ISSUED' | 'RECEIVED';
export type PaymentStatus = 'UNPAID' | 'PAID';

/** Blank text is '' in the domain (NULL in the database). */
export interface Finance {
  readonly category: FinCategory;
  readonly amount: number; // integer Toman, 1..999_999_999_999
  readonly bank: string; // installment lender or check bank
  readonly installmentTotal: number | null; // INSTALLMENT only, 1..999
  readonly installmentsPaidBefore: number; // INSTALLMENT only, 0..total-1
  readonly checkDirection: CheckDirection | null; // CHECK only, required
  readonly checkNumber: string; // CHECK only, digits, ≤ 20
  readonly sayadId: string; // CHECK only, exactly 16 Latin digits
  readonly counterparty: string; // CHECK: payee (ISSUED) or payer (RECEIVED)
}

/** A ledger row; title, finance fields and frequency are a snapshot taken when it is created. */
export interface Payment
  extends Pick<Finance, 'category' | 'amount' | 'bank' | 'installmentTotal' | 'checkDirection'>,
    Pick<Finance, 'checkNumber' | 'sayadId' | 'counterparty'> {
  readonly id: number;
  readonly reminderId: number;
  readonly dueAt: number;
  readonly dueEpochDay: number;
  readonly status: PaymentStatus;
  readonly paidAt: number | null;
  readonly title: string;
  readonly installmentNumber: number | null;
  readonly frequency: Frequency | null;
}

/** Received checks are never expenses. */
export function isExpense(category: FinCategory, direction: CheckDirection | null): boolean {
  return !(category === 'CHECK' && direction === 'RECEIVED');
}
