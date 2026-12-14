import { monthLength, toGregorian } from '../../core/jalali/jalali';
import { DAY_MS, epochDayOf, fromLocal, jalaliOf, toLocal, weekDayOf } from '../../core/zone';
import { WEEK_DAY, type LocalTime, type Recurrence, type WeekDay } from '../model/reminder';
import { nextOccurrence } from './nextOccurrence';

const TEHRAN = 'Asia/Tehran';
const NY = 'America/New_York';
const { SAT, MON, WED, FRI } = WEEK_DAY;

/** "1405-07-25" → epoch day */
const jd = (s: string) => {
  const [year, month, day] = s.split('-').map(Number) as [number, number, number];
  return epochDayOf({ year, month, day });
};
/** "1405-07-25 10:00" in Tehran → epoch millis */
const at = (s: string) => {
  const [d, t] = s.split(' ') as [string, string];
  const [h, m] = t.split(':').map(Number) as [number, number];
  return fromLocal(jd(d), h, m, TEHRAN);
};
const show = (t: number | null) => {
  if (t === null) return null;
  const l = toLocal(t, TEHRAN);
  const j = jalaliOf(l.epochDay);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${j.year}-${p(j.month)}-${p(j.day)} ${p(l.hour)}:${p(l.minute)}`;
};
const hm = (s: string): LocalTime => {
  const [hour, minute] = s.split(':').map(Number) as [number, number];
  return { hour, minute };
};
const once = (d: string): Recurrence => ({ kind: 'ONCE', date: jd(d) });
const daily = (d: string): Recurrence => ({ kind: 'DAILY', startDate: jd(d) });
const weekly = (...days: WeekDay[]): Recurrence => ({ kind: 'WEEKLY', days: new Set(days) });
const monthly = (dayOfMonth: number): Recurrence => ({ kind: 'MONTHLY', dayOfMonth });

// Android v1.0 §6.3 — fixed truth.
const N: [string, Recurrence, string, string, string | null][] = [
  ['N01', once('1405-08-10'), '10:00', '1405-07-25 10:00', '1405-08-10 10:00'],
  ['N02', once('1405-07-25'), '09:00', '1405-07-25 10:00', null],
  ['N03', once('1405-07-25'), '10:00', '1405-07-25 10:00', null],
  ['N04', daily('1405-07-25'), '08:00', '1405-07-25 10:00', '1405-07-26 08:00'],
  ['N05', daily('1405-07-20'), '18:30', '1405-07-25 10:00', '1405-07-25 18:30'],
  ['N06', daily('1405-07-25'), '10:00', '1405-07-25 10:00', '1405-07-26 10:00'],
  ['N07', daily('1405-08-01'), '08:00', '1405-07-25 10:00', '1405-08-01 08:00'],
  ['N08', daily('1405-01-01'), '08:00', '1405-12-29 09:00', '1406-01-01 08:00'],
  ['N09', weekly(SAT, MON, WED), '18:30', '1405-07-25 10:00', '1405-07-25 18:30'],
  ['N10', weekly(SAT, MON, WED), '18:30', '1405-07-25 19:00', '1405-07-27 18:30'],
  ['N11', weekly(FRI), '09:00', '1405-07-25 10:00', '1405-08-01 09:00'],
  ['N12', weekly(SAT), '10:00', '1405-07-25 10:00', '1405-08-02 10:00'],
  ['N13', monthly(31), '10:00', '1405-07-25 10:00', '1405-07-30 10:00'],
  ['N14', monthly(31), '10:00', '1405-07-30 10:00', '1405-08-30 10:00'],
  ['N15', monthly(1), '09:00', '1405-07-25 10:00', '1405-08-01 09:00'],
  ['N16', monthly(25), '09:00', '1405-07-25 10:00', '1405-08-25 09:00'],
  ['N17', monthly(31), '09:00', '1405-06-20 09:00', '1405-06-31 09:00'],
  ['N18', monthly(30), '09:00', '1405-12-01 09:00', '1405-12-29 09:00'],
  ['N19', monthly(30), '09:00', '1408-12-01 09:00', '1408-12-30 09:00'],
  ['N20', monthly(31), '09:00', '1405-12-29 10:00', '1406-01-31 09:00'],
];

describe('nextOccurrence — N01–N20 (Android v1.0 §6.3)', () => {
  it.each(N)('%s', (_id, rule, time, after, expected) => {
    expect(show(nextOccurrence(rule, hm(time), at(after), TEHRAN))).toBe(expected);
  });

  it('Gregorian dates and weekdays named in the table', () => {
    const greg = (rule: Recurrence, time: string, after: string) =>
      toGregorian(jalaliOf(toLocal(nextOccurrence(rule, hm(time), at(after), TEHRAN)!, TEHRAN).epochDay));
    expect(greg(once('1405-08-10'), '10:00', '1405-07-25 10:00')).toEqual({ year: 2026, month: 11, day: 1 });
    expect(greg(daily('1405-01-01'), '08:00', '1405-12-29 09:00')).toEqual({ year: 2027, month: 3, day: 21 });
    expect(greg(monthly(31), '09:00', '1405-06-20 09:00')).toEqual({ year: 2026, month: 9, day: 22 });
    expect(greg(monthly(31), '09:00', '1405-12-29 10:00')).toEqual({ year: 2027, month: 4, day: 20 });
    expect(weekDayOf(jd('1405-07-25'))).toBe(SAT);
    expect(weekDayOf(jd('1405-07-27'))).toBe(MON);
    expect(weekDayOf(jd('1405-08-01'))).toBe(FRI);
  });

  it('an empty weekly set has no occurrence', () => {
    expect(nextOccurrence(weekly(), hm('10:00'), at('1405-07-25 10:00'), TEHRAN)).toBeNull();
  });
});

describe('nextOccurrence — DST gap (America/New_York)', () => {
  it('daily 02:30 on 2026-03-08 (nonexistent) moves forward to 03:30 EDT', () => {
    const rule: Recurrence = { kind: 'DAILY', startDate: Date.UTC(2026, 2, 1) / DAY_MS };
    const after = Date.UTC(2026, 2, 7, 17, 0); // 2026-03-07 12:00 EST
    const t = nextOccurrence(rule, hm('02:30'), after, NY);
    expect(t).toBe(Date.UTC(2026, 2, 8, 7, 30));
    expect(nextOccurrence(rule, hm('02:30'), t!, NY)).toBe(Date.UTC(2026, 2, 9, 6, 30));
  });
});

/** mulberry32 — deterministic, so a failure is reproducible. */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let x = Math.imul(s ^ (s >>> 15), 1 | s);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4_294_967_296;
  };
}

/** Independent oracle: does local day `d` carry an occurrence of `rule`? */
function matches(rule: Recurrence, d: number): boolean {
  switch (rule.kind) {
    case 'ONCE':
      return d === rule.date;
    case 'DAILY':
      return d >= rule.startDate;
    case 'WEEKLY':
      return rule.days.has(weekDayOf(d));
    case 'MONTHLY': {
      const j = jalaliOf(d);
      return j.day === Math.min(rule.dayOfMonth, monthLength(j.year, j.month));
    }
  }
}

describe('nextOccurrence — property (2,000 seeded cases)', () => {
  it('equals the first matching day whose time is strictly after `after`', () => {
    const r = rng(1405);
    const int = (lo: number, hi: number) => lo + Math.floor(r() * (hi - lo + 1));
    const base = jd('1400-01-01');
    const range = jd('1410-12-29') - base;
    for (let i = 0; i < 2000; i += 1) {
      const zone = i % 4 === 3 ? NY : TEHRAN;
      const afterDay = base + int(0, range);
      const after = fromLocal(afterDay, int(0, 23), int(0, 59), zone) + int(0, 59) * 1000;
      const time = { hour: int(0, 23), minute: int(0, 59) };
      const kind = int(0, 3);
      const allDays: WeekDay[] = [0, 1, 2, 3, 4, 5, 6];
      const rule: Recurrence =
        kind === 0
          ? { kind: 'ONCE', date: afterDay + int(-40, 40) }
          : kind === 1
            ? { kind: 'DAILY', startDate: afterDay + int(-40, 40) }
            : kind === 2
              ? { kind: 'WEEKLY', days: new Set(allDays.filter(() => r() < 0.4)) }
              : { kind: 'MONTHLY', dayOfMonth: int(1, 31) };
      let expected: number | null = null;
      for (let d = toLocal(after, zone).epochDay; d <= afterDay + 75; d += 1) {
        const t = fromLocal(d, time.hour, time.minute, zone);
        if (matches(rule, d) && t > after) {
          expected = t;
          break;
        }
      }
      const actual = nextOccurrence(rule, time, after, zone);
      if (actual !== expected) {
        throw new Error(`case ${i}: ${JSON.stringify({ rule, days: [...('days' in rule ? rule.days : [])], time, after, zone })}`);
      }
      if (actual !== null) expect(actual).toBeGreaterThan(after);
    }
  });
});
