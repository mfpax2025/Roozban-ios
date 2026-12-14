import { dayOfWeek, toGregorian } from './jalali/jalali';
import { DAY_MS, epochDayOf, fromLocal, jalaliOf, offsetAt, toLocal, weekDayOf } from './zone';

const NY = 'America/New_York';
const TEHRAN = 'Asia/Tehran';
const day = (y: number, m: number, d: number) => Date.UTC(y, m - 1, d) / DAY_MS;

describe('zone helper', () => {
  it('Tehran is +3:30 all year (no DST)', () => {
    expect(offsetAt(TEHRAN, Date.UTC(2026, 0, 15))).toBe(3.5 * 3_600_000);
    expect(offsetAt(TEHRAN, Date.UTC(2026, 6, 15))).toBe(3.5 * 3_600_000);
    expect(fromLocal(day(2026, 11, 1), 10, 0, TEHRAN)).toBe(Date.UTC(2026, 10, 1, 6, 30));
  });

  it('round-trips local time and epoch millis', () => {
    const t = Date.UTC(2026, 10, 1, 6, 30);
    expect(toLocal(t, TEHRAN)).toEqual({ epochDay: day(2026, 11, 1), hour: 10, minute: 0 });
    expect(toLocal(Date.UTC(2026, 10, 1, 21, 0), TEHRAN)).toEqual({
      epochDay: day(2026, 11, 2),
      hour: 0,
      minute: 30,
    });
    expect(toLocal(Date.UTC(2026, 0, 1, 2, 0), NY)).toEqual({ epochDay: day(2025, 12, 31), hour: 21, minute: 0 });
  });

  it('New York DST gap: 02:30 on 2026-03-08 moves forward to 03:30 EDT', () => {
    const t = fromLocal(day(2026, 3, 8), 2, 30, NY);
    expect(t).toBe(Date.UTC(2026, 2, 8, 7, 30));
    expect(toLocal(t, NY)).toEqual({ epochDay: day(2026, 3, 8), hour: 3, minute: 30 });
    expect(fromLocal(day(2026, 3, 8), 1, 59, NY)).toBe(Date.UTC(2026, 2, 8, 6, 59));
    expect(fromLocal(day(2026, 3, 8), 3, 0, NY)).toBe(Date.UTC(2026, 2, 8, 7, 0));
  });

  it('New York DST overlap: 01:30 on 2026-11-01 takes the earlier offset (EDT)', () => {
    expect(fromLocal(day(2026, 11, 1), 1, 30, NY)).toBe(Date.UTC(2026, 10, 1, 5, 30));
    expect(fromLocal(day(2026, 11, 1), 2, 0, NY)).toBe(Date.UTC(2026, 10, 1, 7, 0));
  });

  it('epoch day ↔ Jalali and weekday agree with core/jalali', () => {
    expect(epochDayOf({ year: 1348, month: 10, day: 11 })).toBe(0); // 1970-01-01
    expect(jalaliOf(day(2027, 3, 21))).toEqual({ year: 1406, month: 1, day: 1 });
    for (let d = day(2020, 1, 1); d < day(2030, 1, 1); d += 37) {
      const j = jalaliOf(d);
      expect(epochDayOf(j)).toBe(d);
      expect(weekDayOf(d)).toBe(dayOfWeek(toGregorian(j)));
    }
    expect(weekDayOf(-1)).toBe(4); // 1969-12-31 Wednesday
  });
});
