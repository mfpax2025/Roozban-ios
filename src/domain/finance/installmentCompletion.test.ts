import { finance, payment, reminder } from '../../../test/helpers/builders';
import type { Payment } from '../model/finance';
import { completionState } from './installmentCompletion';

const loan = (total: number | null, paidBefore: number, completedAt: number | null = null) =>
  reminder({ id: 7, completedAt,
    finance: finance({ category: 'INSTALLMENT', installmentTotal: total, installmentsPaidBefore: paidBefore }) });

/** Rows numbered from..to with the given status. */
const rows = (from: number, to: number, status: Payment['status']) =>
  Array.from({ length: to - from + 1 }, (_, i) => payment({ id: from + i, reminderId: 7, installmentNumber: from + i, status }));

describe('completionState — IC01–IC06 (Android v1.6 §4)', () => {
  it('IC01: total 36, paidBefore 10, rows 11–35 PAID, row 36 not created → IN_PROGRESS', () => {
    expect(completionState(loan(36, 10), rows(11, 35, 'PAID'))).toBe('IN_PROGRESS');
  });

  it('IC02: IC01 + row 36 PAID → AWAITING_CONFIRMATION', () => {
    expect(completionState(loan(36, 10), rows(11, 36, 'PAID'))).toBe('AWAITING_CONFIRMATION');
  });

  it('IC03: total 12, paidBefore edited to 12, row 11 UNPAID → IN_PROGRESS', () => {
    expect(completionState(loan(12, 12), rows(11, 11, 'UNPAID'))).toBe('IN_PROGRESS');
  });

  it('IC04: IC02 with completedAt set → CONFIRMED', () => {
    expect(completionState(loan(36, 10, 1_000), rows(11, 36, 'PAID'))).toBe('CONFIRMED');
  });

  it('IC05: RENT reminder; INSTALLMENT with total null → NOT_APPLICABLE', () => {
    expect(completionState(reminder({ finance: finance({ category: 'RENT' }) }), [])).toBe('NOT_APPLICABLE');
    expect(completionState(loan(null, 0), [])).toBe('NOT_APPLICABLE');
    expect(completionState(reminder({ finance: null }), [])).toBe('NOT_APPLICABLE');
  });

  it('IC06: total edited 36 → 30, paidBefore 10, rows 11–30 PAID, none UNPAID → AWAITING_CONFIRMATION', () => {
    expect(completionState(loan(30, 10), rows(11, 30, 'PAID'))).toBe('AWAITING_CONFIRMATION');
  });

  it('rows of another reminder are not counted', () => {
    const other = rows(11, 36, 'PAID').map((p) => ({ ...p, reminderId: 8 }));
    expect(completionState(loan(36, 10), other)).toBe('IN_PROGRESS');
  });
});
