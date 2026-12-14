/**
 * @jest-environment node
 */
import { group } from '../../core/format/amountText';
import { NOW_F, seedFixtureF } from '../../../test/fixtures/fixtureF';
import { finance, payment, reminder } from '../../../test/helpers/builders';
import { TEHRAN, at, jd, show, useCaseDeps as makeDeps } from '../../../test/helpers/useCaseDeps';
import type { Payment } from '../model/finance';
import type { Reminder } from '../model/reminder';
import { type MonthSummary, monthSummary, summaryPages } from './monthSummary';

const now = at(NOW_F);

async function fixture() {
  const { d } = await makeDeps(NOW_F);
  const ids = await seedFixtureF(d);
  return { ids, reminders: await d.repos.reminders.all(), rows: await d.repos.payments.all() };
}

/** "P2 PAID 07-01" / "R2 UPCOMING 07-30 (12/36)" */
function itemsText(s: MonthSummary, ids: Awaited<ReturnType<typeof fixture>>['ids']) {
  const name = (map: Record<string, number>, id: number) => Object.keys(map).find((k) => map[k] === id)!;
  return s.items.map((i) => {
    const ref = i.paymentId === null ? name(ids.r, i.reminderId) : name(ids.p, i.paymentId);
    const no = i.installmentNumber === null ? '' : ` (${i.installmentNumber}/${i.installmentTotal})`;
    return `${ref} ${i.status} ${show(i.dueAt)!.slice(5, 10)}${no}${i.expense ? '' : ' received'}`;
  });
}

describe('monthSummary on fixture F (Android v1.1 §6.2, now 1405-07-25 10:00)', () => {
  it('Mehr 1405', async () => {
    const { ids, reminders, rows } = await fixture();
    const s = monthSummary(1405, 7, reminders, rows, now, TEHRAN);
    expect(s).toMatchObject({
      total: 50_350_000, paid: 15_000_000, remaining: 35_350_000, overdueThisMonth: 30_500_000,
      carriedOverdue: 8_500_000, receivedTotal: 0,
      byCategory: { INSTALLMENT: 12_700_000, CHECK: 22_000_000, RENT: 15_000_000, GENERAL: 650_000 },
    });
    expect(itemsText(s, ids)).toEqual([
      'P2 PAID 07-01', 'P5 OVERDUE 07-20 (7/60)', 'P6 OVERDUE 07-23', 'R5 DUE_TODAY 07-25', 'R2 UPCOMING 07-30 (12/36)',
    ]);
  });

  it('Aban 1405', async () => {
    const { ids, reminders, rows } = await fixture();
    const s = monthSummary(1405, 8, reminders, rows, now, TEHRAN);
    expect(s).toMatchObject({
      total: 27_700_000, paid: 0, remaining: 27_700_000, overdueThisMonth: 0, carriedOverdue: null,
      receivedTotal: 18_000_000, byCategory: { INSTALLMENT: 12_700_000, CHECK: 0, RENT: 15_000_000, GENERAL: 0 },
    });
    expect(itemsText(s, ids)).toEqual([
      'R1 UPCOMING 08-01', 'R6 UPCOMING 08-05 received', 'R3 UPCOMING 08-20 (8/60)', 'R2 UPCOMING 08-30 (13/36)',
    ]);
  });

  it('empty month: zeros, carriedOverdue null, all four category keys', () => {
    const s = monthSummary(1405, 7, [], [], at('1405-09-10 10:00'), TEHRAN);
    expect(s).toEqual({
      year: 1405, month: 7, total: 0, paid: 0, remaining: 0, overdueThisMonth: 0, carriedOverdue: null,
      byCategory: { INSTALLMENT: 0, CHECK: 0, RENT: 0, GENERAL: 0 }, receivedTotal: 0, items: [],
    });
  });

  it('a disabled financial reminder: no projection, its UNPAID row still counted', async () => {
    const { reminders, rows, ids } = await fixture();
    const off = reminders.map((r) => (r.id === ids.r.R3 ? { ...r, enabled: false } : r));
    const s = monthSummary(1405, 8, off, rows, now, TEHRAN);
    expect(s.total).toBe(27_700_000 - 8_500_000);
    expect(monthSummary(1405, 7, off, rows, now, TEHRAN)).toMatchObject({ overdueThisMonth: 30_500_000, carriedOverdue: 8_500_000 });
  });

  it('a paid row on the pending date is counted once (no projection on a day with a row)', async () => {
    const { reminders, rows, ids } = await fixture();
    const r5 = reminders.find((r) => r.id === ids.r.R5)!;
    const paidToday = payment({ id: 99, reminderId: r5.id, dueAt: r5.nextTriggerAt!, dueEpochDay: jd('1405-07-25'),
      status: 'PAID', paidAt: now, category: 'GENERAL', amount: 650_000, installmentNumber: null, installmentTotal: null });
    const s = monthSummary(1405, 7, reminders, [...rows, paidToday], now, TEHRAN);
    expect(s).toMatchObject({ total: 50_350_000, paid: 15_650_000 });
    expect(s.items.filter((i) => i.reminderId === r5.id)).toHaveLength(1);
  });

  it('the installment total stops projections', () => {
    const loan = reminder({ id: 5, time: { hour: 10, minute: 0 }, recurrence: { kind: 'MONTHLY', dayOfMonth: 1 },
      nextTriggerAt: at('1405-08-01 10:00'),
      finance: finance({ category: 'INSTALLMENT', amount: 1_000, installmentTotal: 12, installmentsPaidBefore: 11 }) });
    expect(monthSummary(1405, 8, [loan], [], now, TEHRAN).items).toHaveLength(1);
    expect(monthSummary(1405, 8, [loan], [], now, TEHRAN).items[0]!.installmentNumber).toBe(12);
    expect(monthSummary(1405, 9, [loan], [], now, TEHRAN).total).toBe(0);
  });

  it('weekly financial: every occurrence in the month; received rows never count as expense', () => {
    const weekly: Reminder = reminder({ id: 6, time: { hour: 18, minute: 0 }, recurrence: { kind: 'WEEKLY', days: new Set([0 as const]) },
      nextTriggerAt: at('1405-07-25 18:00'), finance: finance({ category: 'RENT', amount: 100 }) });
    const received: Payment = payment({ id: 50, reminderId: 9, dueAt: at('1405-07-10 10:00'), dueEpochDay: jd('1405-07-10'),
      status: 'PAID', paidAt: at('1405-07-10 11:00'), category: 'CHECK', checkDirection: 'RECEIVED', amount: 7_000 });
    const s = monthSummary(1405, 7, [weekly], [received], now, TEHRAN);
    expect(s.items.filter((i) => i.reminderId === 6).map((i) => show(i.dueAt))).toEqual(['1405-07-25 18:00']);
    expect(s).toMatchObject({ total: 100, paid: 0, receivedTotal: 7_000 });
    expect(monthSummary(1405, 8, [weekly], [], now, TEHRAN).items).toHaveLength(5); // Aban 1405 Saturdays: 2, 9, 16, 23, 30
  });
});

describe('summaryPages HP01–HP02 (Android v1.6 §7, fixture F)', () => {
  it('HP01: page 0 Mehr 1405 — ۳۵٬۳۵۰٬۰۰۰ remaining, ۱۵٬۰۰۰٬۰۰۰ of ۵۰٬۳۵۰٬۰۰۰', async () => {
    const { reminders, rows } = await fixture();
    const [page0] = summaryPages(reminders, rows, now, TEHRAN);
    expect([page0.year, page0.month]).toEqual([1405, 7]);
    expect([page0.remaining, page0.paid, page0.total].map((n) => group(n, true))).toEqual(['۳۵٬۳۵۰٬۰۰۰', '۱۵٬۰۰۰٬۰۰۰', '۵۰٬۳۵۰٬۰۰۰']);
  });

  it('HP02: page 1 Aban 1405 — ۲۷٬۷۰۰٬۰۰۰ remaining, ۰ of ۲۷٬۷۰۰٬۰۰۰', async () => {
    const { reminders, rows } = await fixture();
    const [, page1] = summaryPages(reminders, rows, now, TEHRAN);
    expect([page1.year, page1.month]).toEqual([1405, 8]);
    expect([page1.remaining, page1.paid, page1.total].map((n) => group(n, true))).toEqual(['۲۷٬۷۰۰٬۰۰۰', '۰', '۲۷٬۷۰۰٬۰۰۰']);
  });

  it('Esfand → next page is Farvardin of the next year', () => {
    const [p0, p1] = summaryPages([], [], at('1405-12-10 10:00'), TEHRAN);
    expect([p0.year, p0.month, p1.year, p1.month]).toEqual([1405, 12, 1406, 1]);
  });
});
