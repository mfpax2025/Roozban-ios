/** Month summary (Android v1.1 §6.1, pure). Received checks are never expenses. Pager pages: v1.6 §7. */
import { monthLength } from '../../core/jalali/jalali';
import { epochDayOf, fromLocal, jalaliOf, toLocal } from '../../core/zone';
import { type CheckDirection, type FinCategory, type Payment, isExpense } from '../model/finance';
import type { Reminder } from '../model/reminder';
import { occurrencesBetween } from '../schedule/occurrences';

export type SummaryStatus = 'PAID' | 'OVERDUE' | 'DUE_TODAY' | 'UPCOMING';

export interface SummaryItem {
  readonly reminderId: number;
  /** The ledger row, or null for a projection of a reminder's future occurrence. */
  readonly paymentId: number | null;
  readonly dueAt: number;
  readonly dueEpochDay: number;
  readonly title: string;
  readonly category: FinCategory;
  readonly checkDirection: CheckDirection | null;
  readonly amount: number;
  readonly installmentNumber: number | null;
  readonly installmentTotal: number | null;
  readonly status: SummaryStatus;
  readonly expense: boolean;
}

export interface MonthSummary {
  readonly year: number;
  readonly month: number;
  readonly total: number;
  readonly paid: number;
  readonly remaining: number;
  readonly overdueThisMonth: number;
  /** UNPAID expense rows before this month — only for the month that contains today, else null. */
  readonly carriedOverdue: number | null;
  readonly byCategory: Readonly<Record<FinCategory, number>>;
  readonly receivedTotal: number;
  /** Expense and received items, by due time. */
  readonly items: readonly SummaryItem[];
}

const sum = (items: readonly SummaryItem[]) => items.reduce((s, i) => s + i.amount, 0);

function rowItem(p: Payment, today: number): SummaryItem {
  const status = p.status === 'PAID' ? 'PAID' : p.dueEpochDay < today ? 'OVERDUE' : 'DUE_TODAY';
  return {
    reminderId: p.reminderId, paymentId: p.id, dueAt: p.dueAt, dueEpochDay: p.dueEpochDay, title: p.title,
    category: p.category, checkDirection: p.checkDirection, amount: p.amount,
    installmentNumber: p.installmentNumber, installmentTotal: p.installmentTotal, status,
    expense: isExpense(p.category, p.checkDirection),
  };
}

/** Future occurrences of an enabled financial reminder up to `to`, limited by remaining installments. */
function projections(r: Reminder, rows: readonly Payment[], to: number, today: number, zone: string): SummaryItem[] {
  const f = r.finance;
  if (!f || !r.enabled || r.nextTriggerAt === null) return [];
  const own = rows.filter((p) => p.reminderId === r.id);
  const taken = new Set(own.map((p) => p.dueEpochDay));
  const installment = f.category === 'INSTALLMENT';
  const total = installment ? f.installmentTotal : null;
  const left = total === null ? Infinity : total - f.installmentsPaidBefore - own.length;
  const dates = occurrencesBetween(r.recurrence, r.time, r.nextTriggerAt, to, zone)
    .map((dueAt) => ({ dueAt, dueEpochDay: toLocal(dueAt, zone).epochDay }))
    .filter((o) => !taken.has(o.dueEpochDay))
    .slice(0, Math.max(0, left));
  return dates.map(({ dueAt, dueEpochDay }, k) => ({
    reminderId: r.id, paymentId: null, dueAt, dueEpochDay, title: r.title, category: f.category,
    checkDirection: f.checkDirection, amount: f.amount,
    installmentNumber: installment ? f.installmentsPaidBefore + own.length + k + 1 : null,
    installmentTotal: total, status: dueEpochDay === today ? 'DUE_TODAY' : 'UPCOMING',
    expense: isExpense(f.category, f.checkDirection),
  }));
}

export function monthSummary(
  year: number, month: number, reminders: readonly Reminder[], rows: readonly Payment[], now: number, zone: string,
): MonthSummary {
  const today = toLocal(now, zone).epochDay;
  const start = epochDayOf({ year, month, day: 1 });
  const end = epochDayOf({ year, month, day: monthLength(year, month) });
  const inMonth = (i: SummaryItem) => i.dueEpochDay >= start && i.dueEpochDay <= end;
  const to = fromLocal(end, 23, 59, zone);
  const items = [
    ...rows.map((p) => rowItem(p, today)),
    ...reminders.flatMap((r) => projections(r, rows, to, today, zone)),
  ].filter(inMonth).sort((a, b) => a.dueAt - b.dueAt || a.reminderId - b.reminderId);
  const expenses = items.filter((i) => i.expense);
  const byCategory: Record<FinCategory, number> = { INSTALLMENT: 0, CHECK: 0, RENT: 0, GENERAL: 0 };
  for (const i of expenses) byCategory[i.category] += i.amount;
  const total = sum(expenses);
  const paid = sum(expenses.filter((i) => i.status === 'PAID'));
  const carried = rows.filter((p) => p.status === 'UNPAID' && p.dueEpochDay < start)
    .filter((p) => isExpense(p.category, p.checkDirection)).reduce((s, p) => s + p.amount, 0);
  return {
    year, month, total, paid, remaining: total - paid,
    overdueThisMonth: sum(expenses.filter((i) => i.status === 'OVERDUE')),
    carriedOverdue: today >= start && today <= end ? carried : null,
    byCategory, receivedTotal: sum(items.filter((i) => !i.expense)), items,
  };
}

/** Home pager (v1.6 §7): page 0 = the Jalali month of today, page 1 = the next month. */
export function summaryPages(
  reminders: readonly Reminder[], rows: readonly Payment[], now: number, zone: string,
): readonly [MonthSummary, MonthSummary] {
  const { year, month } = jalaliOf(toLocal(now, zone).epochDay);
  const [ny, nm] = month === 12 ? [year + 1, 1] : [year, month + 1];
  return [monthSummary(year, month, reminders, rows, now, zone), monthSummary(ny, nm, reminders, rows, now, zone)];
}
