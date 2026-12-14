import {
  dayOfWeek,
  fromGregorian,
  isLeap,
  isValid,
  monthLength,
  toGregorian,
  WEEK_DAY,
  type WeekDay,
  type GregorianDate,
  type JalaliDate,
} from './jalali';

// Android v1.0 §5.3 — fixed truth. Never change a row to fit the code.
const VECTORS: readonly [string, string, WeekDay][] = [
  ['1979-02-11', '1357-11-22', WEEK_DAY.SUN],
  ['2000-01-01', '1378-10-11', WEEK_DAY.SAT],
  ['2024-03-20', '1403-01-01', WEEK_DAY.WED],
  ['2025-03-20', '1403-12-30', WEEK_DAY.THU],
  ['2025-03-21', '1404-01-01', WEEK_DAY.FRI],
  ['2026-03-20', '1404-12-29', WEEK_DAY.FRI],
  ['2026-03-21', '1405-01-01', WEEK_DAY.SAT],
  ['2026-09-22', '1405-06-31', WEEK_DAY.TUE],
  ['2026-09-23', '1405-07-01', WEEK_DAY.WED],
  ['2026-10-17', '1405-07-25', WEEK_DAY.SAT],
  ['2026-10-22', '1405-07-30', WEEK_DAY.THU],
  ['2026-10-23', '1405-08-01', WEEK_DAY.FRI],
  ['2026-11-01', '1405-08-10', WEEK_DAY.SUN],
  ['2027-03-20', '1405-12-29', WEEK_DAY.SAT],
  ['2027-03-21', '1406-01-01', WEEK_DAY.SUN],
  ['2029-03-19', '1407-12-29', WEEK_DAY.MON],
  ['2030-03-20', '1408-12-30', WEEK_DAY.WED],
];

function parse(text: string): { year: number; month: number; day: number } {
  const [year, month, day] = text.split('-').map(Number);
  return { year: year!, month: month!, day: day! };
}

describe('§5.3 vectors', () => {
  it.each(VECTORS)('%s ⇄ %s', (g, j, weekDay) => {
    expect(fromGregorian(parse(g))).toEqual(parse(j));
    expect(toGregorian(parse(j))).toEqual(parse(g));
    expect(dayOfWeek(parse(g))).toBe(weekDay);
  });
});

describe('round trip', () => {
  it('every day 1300-01-01 … 1500-12-29 maps to consecutive Gregorian days and back', () => {
    let previous: GregorianDate | null = null;
    let days = 0;
    for (let year = 1300; year <= 1500; year += 1) {
      for (let month = 1; month <= 12; month += 1) {
        const last = year === 1500 && month === 12 ? 29 : monthLength(year, month);
        for (let day = 1; day <= last; day += 1) {
          const j: JalaliDate = { year, month, day };
          const g = toGregorian(j);
          expect(fromGregorian(g)).toEqual(j);
          if (previous) {
            const step = Date.UTC(g.year, g.month - 1, g.day) -
              Date.UTC(previous.year, previous.month - 1, previous.day);
            expect(step).toBe(86_400_000);
          }
          previous = g;
          days += 1;
        }
      }
    }
    expect(days).toBeGreaterThan(73_000);
    expect(toGregorian({ year: 1300, month: 1, day: 1 })).toEqual({ year: 1921, month: 3, day: 21 });
  });
});

describe('isLeap', () => {
  it('leap years 1395–1436 are exactly the §5.3 list', () => {
    const leaps: number[] = [];
    for (let year = 1395; year <= 1436; year += 1) if (isLeap(year)) leaps.push(year);
    expect(leaps).toEqual([1395, 1399, 1403, 1408, 1412, 1416, 1420, 1424, 1428, 1432, 1436]);
  });

  it.each([1404, 1405, 1406, 1407])('%i is not leap', (year) => {
    expect(isLeap(year)).toBe(false);
  });
});

describe('monthLength', () => {
  it('1403 (leap)', () => {
    const lengths = Array.from({ length: 12 }, (_, i) => monthLength(1403, i + 1));
    expect(lengths).toEqual([31, 31, 31, 31, 31, 31, 30, 30, 30, 30, 30, 30]);
  });

  it('1405 (not leap)', () => {
    const lengths = Array.from({ length: 12 }, (_, i) => monthLength(1405, i + 1));
    expect(lengths).toEqual([31, 31, 31, 31, 31, 31, 30, 30, 30, 30, 30, 29]);
  });
});

describe('isValid', () => {
  it('Esfand 30 only in leap years', () => {
    expect(isValid({ year: 1405, month: 12, day: 30 })).toBe(false);
    expect(isValid({ year: 1408, month: 12, day: 30 })).toBe(true);
  });

  it.each([
    [1405, 0, 1],
    [1405, 13, 1],
    [1405, 1, 0],
    [1405, 1, 32],
    [1405, 7, 31],
    [0, 1, 1],
    [3178, 1, 1],
    [1405.5, 1, 1],
    [1405, 1, 1.5],
  ])('%s-%s-%s is invalid', (year, month, day) => {
    expect(isValid({ year, month, day })).toBe(false);
  });

  it('toGregorian throws on an invalid date', () => {
    expect(() => toGregorian({ year: 1405, month: 12, day: 30 })).toThrow(RangeError);
  });

  it('fromGregorian and dayOfWeek throw on an invalid Gregorian date', () => {
    expect(() => fromGregorian({ year: 2026, month: 2, day: 29 })).toThrow(RangeError);
    expect(() => fromGregorian({ year: 2026, month: 13, day: 1 })).toThrow(RangeError);
    expect(() => dayOfWeek({ year: 2026, month: 4, day: 31 })).toThrow(RangeError);
    expect(fromGregorian({ year: 2024, month: 2, day: 29 })).toEqual({ year: 1402, month: 12, day: 10 });
  });
});

describe('dayOfWeek', () => {
  it('Saturday = 0 … Friday = 6 for a whole week', () => {
    const week = [17, 18, 19, 20, 21, 22, 23].map((day) => dayOfWeek({ year: 2026, month: 10, day }));
    expect(week).toEqual([
      WEEK_DAY.SAT, WEEK_DAY.SUN, WEEK_DAY.MON, WEEK_DAY.TUE, WEEK_DAY.WED, WEEK_DAY.THU, WEEK_DAY.FRI,
    ]);
    expect(week).toEqual([0, 1, 2, 3, 4, 5, 6]);
  });

  it('matches (JS weekday + 1) % 7 for every day of 2000–2030', () => {
    for (let t = Date.UTC(2000, 0, 1); t <= Date.UTC(2030, 11, 31); t += 86_400_000) {
      const d = new Date(t);
      const g = { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate() };
      expect(dayOfWeek(g)).toBe((d.getUTCDay() + 1) % 7);
    }
  });
});
