/** Fixture F — Android v1.1 §4.3 (now 1405-07-25 10:00 Asia/Tehran). Used by ledger, summary, archive. */
import type { Finance, Payment } from '../../src/domain/model/finance';
import type { Recurrence, Reminder } from '../../src/domain/model/reminder';
import type { UseCaseDeps } from '../../src/domain/usecase/ports';
import { finance, reminder } from '../helpers/builders';
import { at, jd } from '../helpers/useCaseDeps';

export const NOW_F = '1405-07-25 10:00';

type Ref = 'R1' | 'R2' | 'R3' | 'R4' | 'R5' | 'R6' | 'R7' | 'R8';
type Row = 'P1' | 'P2' | 'P3' | 'P4' | 'P5' | 'P6' | 'P7';

const monthly = (dayOfMonth: number): Recurrence => ({ kind: 'MONTHLY', dayOfMonth });
const once = (date: string): Recurrence => ({ kind: 'ONCE', date: jd(date) });

const REMINDERS: [Ref, string, Recurrence, number, string | null, Partial<Finance> | null][] = [
  ['R1', 'اجاره خانه', monthly(1), 9, '1405-08-01 09:00', { category: 'RENT', amount: 15_000_000 }],
  ['R2', 'قسط بانک ملت', monthly(31), 10, '1405-07-30 10:00',
    { category: 'INSTALLMENT', amount: 4_200_000, installmentTotal: 36, installmentsPaidBefore: 10, bank: 'بانک ملت' }],
  ['R3', 'قسط وام مسکن', monthly(20), 9, '1405-08-20 09:00',
    { category: 'INSTALLMENT', amount: 8_500_000, installmentTotal: 60, installmentsPaidBefore: 5, bank: 'بانک مسکن' }],
  ['R4', 'چک خرید یخچال', once('1405-07-23'), 9, null,
    { category: 'CHECK', checkDirection: 'ISSUED', amount: 22_000_000, bank: 'بانک سامان', checkNumber: '742118',
      sayadId: '1234567890123456' }],
  ['R5', 'قبض برق', once('1405-07-25'), 12, '1405-07-25 12:00', { category: 'GENERAL', amount: 650_000 }],
  ['R6', 'چک آقای رضایی', once('1405-08-05'), 10, '1405-08-05 10:00',
    { category: 'CHECK', checkDirection: 'RECEIVED', amount: 18_000_000 }],
  ['R7', 'قبض گاز', once('1405-06-18'), 9, null, { category: 'GENERAL', amount: 420_000 }],
  ['R8', 'قرص فشار خون', { kind: 'DAILY', startDate: jd('1405-07-01') }, 8, '1405-07-26 08:00', null],
];

const ROWS: [Row, Ref, string, string | null, number | null][] = [
  ['P1', 'R1', '1405-06-01 09:00', '1405-06-02 11:00', null],
  ['P2', 'R1', '1405-07-01 09:00', '1405-07-01 09:30', null],
  ['P3', 'R2', '1405-06-31 10:00', '1405-06-31 10:15', 11],
  ['P4', 'R3', '1405-06-20 09:00', null, 6],
  ['P5', 'R3', '1405-07-20 09:00', null, 7],
  ['P6', 'R4', '1405-07-23 09:00', null, null],
  ['P7', 'R7', '1405-06-18 09:00', '1405-06-18 12:00', null],
];

export interface FixtureF {
  readonly r: Record<Ref, number>;
  readonly p: Record<Row, number>;
}

/** Inserts R1–R8 and P1–P7 (rows carry their reminder's snapshot) and returns their ids. */
export async function seedFixtureF(d: UseCaseDeps): Promise<FixtureF> {
  const r = {} as Record<Ref, number>;
  const saved = new Map<Ref, Reminder>();
  for (const [ref, title, recurrence, hour, next, fin] of REMINDERS) {
    const item = reminder({
      id: 0, title, recurrence, time: { hour, minute: 0 }, nextTriggerAt: next === null ? null : at(next),
      enabled: next !== null, soundEnabled: true, finance: fin === null ? null : finance(fin),
      createdAt: at('1405-06-01 08:00'), updatedAt: at('1405-06-01 08:00'),
    });
    r[ref] = await d.repos.reminders.save(item);
    saved.set(ref, { ...item, id: r[ref] });
  }
  const p = {} as Record<Row, number>;
  for (const [row, ref, due, paid, number] of ROWS) {
    const owner = saved.get(ref)!;
    const f = owner.finance!;
    const payment: Payment = {
      id: 0, reminderId: owner.id, dueAt: at(due), dueEpochDay: jd(due.split(' ')[0]!),
      status: paid === null ? 'UNPAID' : 'PAID', paidAt: paid === null ? null : at(paid), title: owner.title,
      category: f.category, checkDirection: f.checkDirection, amount: f.amount, bank: f.bank,
      installmentNumber: number, installmentTotal: number === null ? null : f.installmentTotal,
      checkNumber: f.checkNumber, sayadId: f.sayadId, counterparty: f.counterparty, frequency: owner.recurrence.kind,
    };
    p[row] = await d.repos.payments.save(payment);
  }
  return { r, p };
}
