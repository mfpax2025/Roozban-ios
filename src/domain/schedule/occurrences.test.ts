import { epochDayOf, fromLocal, jalaliOf, toLocal } from '../../core/zone';
import type { Recurrence } from '../model/reminder';
import { MAX_OCCURRENCES, occurrencesBetween } from './occurrences';

const TEHRAN = 'Asia/Tehran';
const at = (year: number, month: number, day: number, h: number, m: number) =>
  fromLocal(epochDayOf({ year, month, day }), h, m, TEHRAN);
const dates = (ts: number[]) =>
  ts.map((t) => {
    const j = jalaliOf(toLocal(t, TEHRAN).epochDay);
    return `${j.month}-${j.day}`;
  });

describe('occurrencesBetween', () => {
  it('Monthly 31 across Mehr–Esfand 1405 clamps to each month (Esfand 1405 has 29)', () => {
    const rule: Recurrence = { kind: 'MONTHLY', dayOfMonth: 31 };
    const ts = occurrencesBetween(rule, { hour: 10, minute: 0 }, at(1405, 7, 1, 0, 0), at(1405, 12, 29, 23, 59), TEHRAN);
    expect(dates(ts)).toEqual(['7-30', '8-30', '9-30', '10-30', '11-30', '12-29']);
    expect(ts.every((t) => toLocal(t, TEHRAN).hour === 10)).toBe(true);
  });

  it('includes `from` itself and `to` itself', () => {
    const rule: Recurrence = { kind: 'MONTHLY', dayOfMonth: 30 };
    const ts = occurrencesBetween(rule, { hour: 10, minute: 0 }, at(1405, 7, 30, 10, 0), at(1405, 8, 30, 10, 0), TEHRAN);
    expect(dates(ts)).toEqual(['7-30', '8-30']);
  });

  it('stops at 62 items', () => {
    const rule: Recurrence = { kind: 'DAILY', startDate: epochDayOf({ year: 1405, month: 1, day: 1 }) };
    const ts = occurrencesBetween(rule, { hour: 8, minute: 0 }, at(1405, 1, 1, 0, 0), at(1406, 1, 1, 0, 0), TEHRAN);
    expect(ts).toHaveLength(MAX_OCCURRENCES);
  });

  it('a Once gives one item; nothing in range gives none', () => {
    const once: Recurrence = { kind: 'ONCE', date: epochDayOf({ year: 1405, month: 8, day: 10 }) };
    const time = { hour: 10, minute: 0 };
    expect(dates(occurrencesBetween(once, time, at(1405, 7, 1, 0, 0), at(1405, 12, 29, 0, 0), TEHRAN))).toEqual(['8-10']);
    const mid: Recurrence = { kind: 'MONTHLY', dayOfMonth: 15 };
    expect(occurrencesBetween(mid, time, at(1405, 7, 16, 0, 0), at(1405, 7, 30, 0, 0), TEHRAN)).toEqual([]);
  });
});
