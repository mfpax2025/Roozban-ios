import { finance, reminder } from '../../test/helpers/builders';
import type { Finance } from '../domain/model/finance';
import { WEEK_DAY, type Recurrence } from '../domain/model/reminder';
import * as m from './reminderMapper';

const withId = (row: ReturnType<typeof m.reminderRow>, id: number) => ({ ...row, id });

describe('reminder mapper', () => {
  const recurrences: Recurrence[] = [
    { kind: 'ONCE', date: 20_400 },
    { kind: 'DAILY', startDate: 20_401 },
    { kind: 'WEEKLY', days: new Set([WEEK_DAY.SAT, WEEK_DAY.TUE, WEEK_DAY.FRI]) },
    { kind: 'MONTHLY', dayOfMonth: 31 },
  ];
  it.each(recurrences)('round-trips $kind', (recurrence) => {
    const r = reminder({ recurrence });
    expect(m.reminderOf(withId(m.reminderRow(r), 7))).toEqual(r);
  });

  const finances: Finance[] = [
    finance({ category: 'INSTALLMENT', bank: 'ملت', installmentTotal: 12, installmentsPaidBefore: 3 }),
    finance({ category: 'CHECK', checkDirection: 'ISSUED', checkNumber: '123456', sayadId: '1234567890123456', counterparty: 'علی', bank: 'ملی' }),
    finance({ category: 'CHECK', checkDirection: 'RECEIVED', checkNumber: '', sayadId: '', counterparty: '' }),
    finance({ category: 'RENT', amount: 1 }),
    finance({ category: 'GENERAL' }),
  ];
  it.each(finances)('round-trips finance $category $checkDirection', (f) => {
    const r = reminder({ finance: f, preNoticeSentFor: 20_399, completedAt: 5 });
    expect(m.reminderOf(withId(m.reminderRow(r), 7))).toEqual(r);
  });

  it('stores Android column values: enum strings, 0/1 flags, blank text as NULL', () => {
    const row = m.reminderRow(reminder({ finance: finance({ category: 'CHECK', checkDirection: 'ISSUED' }) }));
    expect(row).toMatchObject({
      frequency: 'ONCE', startEpochDay: 20_400, weekDaysMask: 0, dayOfMonth: null, enabled: 1, soundEnabled: 0,
      preNoticeEnabled: 1, category: 'CHECK', checkDirection: 'ISSUED', bank: null, checkNumber: null,
      sayadId: null, counterparty: null, description: '',
    });
    expect(m.reminderRow(reminder())).toMatchObject({ category: null, amount: null, installmentsPaidBefore: 0 });
  });

  it('maps weekday mask bit0 = SAT … bit6 = FRI', () => {
    const all = Object.values(WEEK_DAY);
    all.forEach((d) => expect(m.maskOf(new Set([d]))).toBe(1 << d));
    expect(m.maskOf(new Set([WEEK_DAY.SAT]))).toBe(1);
    expect(m.maskOf(new Set([WEEK_DAY.FRI]))).toBe(64);
    expect(m.maskOf(new Set(all))).toBe(127);
    expect([...m.daysOf(0b1000101)]).toEqual([WEEK_DAY.SAT, WEEK_DAY.MON, WEEK_DAY.FRI]);
  });

  it('skips rows with an unknown frequency, missing date or unknown category', () => {
    const row = withId(m.reminderRow(reminder()), 7);
    expect(m.reminderOf({ ...row, frequency: 'YEARLY' })).toBeNull();
    expect(m.reminderOf({ ...row, startEpochDay: null })).toBeNull();
    expect(m.reminderOf({ ...row, frequency: 'MONTHLY', dayOfMonth: null })).toBeNull();
    expect(m.reminderOf({ ...row, category: 'LOAN', amount: 5 })).toBeNull();
  });
});
