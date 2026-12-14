/** Archive report (Android v1.1 §7.1, v1.3 §7.2, v1.4 §10 L1), pure. Received checks are never expenses. */
import { epochDayOf, jalaliOf, toLocal } from '../../core/zone';
import { type FinCategory, type Payment, isExpense } from '../model/finance';

export interface YearMonth { readonly year: number; readonly month: number }

export interface ReportMonth extends YearMonth {
  readonly total: number; // expense total (may be 0 with only collected checks)
  readonly rows: readonly Payment[]; // expense and collected rows, newest due first
}

export interface ArchiveReport {
  readonly from: YearMonth; readonly to: YearMonth;
  readonly categories: ReadonlySet<FinCategory>; // empty = all
  readonly months: readonly ReportMonth[]; // newest first, every month of the range
  readonly total: number; readonly count: number; readonly lateCount: number; // expense rows only
  readonly byCategory: Readonly<Record<FinCategory, number>>;
  readonly receivedTotal: number; readonly receivedCount: number; // collected checks
}

const index = (m: YearMonth) => m.year * 12 + m.month - 1;
const monthOf = (i: number): YearMonth => ({ year: Math.floor(i / 12), month: (i % 12) + 1 });

/** Paid on a later local day than due. */
export const isLate = (p: Payment, zone: string) => p.paidAt !== null && toLocal(p.paidAt, zone).epochDay > p.dueEpochDay;

/** v1.3 §7.2: earliest PAID due month → the later of this month and the latest PAID due month. */
export function defaultRange(rows: readonly Payment[], now: number, zone: string): { from: YearMonth; to: YearMonth } {
  const days = rows.filter((p) => p.status === 'PAID').map((p) => index(jalaliOf(p.dueEpochDay)));
  const current = index(jalaliOf(toLocal(now, zone).epochDay));
  return { from: monthOf(Math.min(current, ...days)), to: monthOf(Math.max(current, ...days)) };
}

export function archiveReport(
  rows: readonly Payment[], from: YearMonth, to: YearMonth, categories: ReadonlySet<FinCategory>, zone: string,
): ArchiveReport {
  const start = epochDayOf({ ...from, day: 1 });
  const end = epochDayOf({ ...monthOf(index(to) + 1), day: 1 });
  const picked = rows
    .filter((p) => p.status === 'PAID' && p.dueEpochDay >= start && p.dueEpochDay < end)
    .filter((p) => categories.size === 0 || categories.has(p.category))
    .sort((a, b) => b.dueAt - a.dueAt);
  const expenses = picked.filter((p) => isExpense(p.category, p.checkDirection));
  const received = picked.filter((p) => !isExpense(p.category, p.checkDirection));
  const sum = (ps: readonly Payment[]) => ps.reduce((s, p) => s + p.amount, 0);
  const byCategory: Record<FinCategory, number> = { INSTALLMENT: 0, CHECK: 0, RENT: 0, GENERAL: 0 };
  for (const p of expenses) byCategory[p.category] += p.amount;
  const months: ReportMonth[] = [];
  for (let i = index(to); i >= index(from); i -= 1) {
    const inMonth = picked.filter((p) => index(jalaliOf(p.dueEpochDay)) === i);
    months.push({ ...monthOf(i), total: sum(inMonth.filter((p) => expenses.includes(p))), rows: inMonth });
  }
  return {
    from, to, categories, months, total: sum(expenses), count: expenses.length,
    lateCount: expenses.filter((p) => isLate(p, zone)).length, byCategory,
    receivedTotal: sum(received), receivedCount: received.length,
  };
}
