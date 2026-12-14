import { dateKey, monthGrid, shiftMonth } from './monthGrid';

describe('monthGrid (Android §10.2: Saturday first)', () => {
  it('1 Aban 1405 is a Friday: 6 leading blanks, 30 days', () => {
    expect(monthGrid(1405, 8)).toEqual({ blanks: 6, days: 30 });
  });
  it('Farvardin has 31 days', () => {
    expect(monthGrid(1405, 1).days).toBe(31);
  });
  it('Esfand has 29 days in 1405 and 30 in the leap year 1408', () => {
    expect(monthGrid(1405, 12).days).toBe(29);
    expect(monthGrid(1408, 12).days).toBe(30);
  });
  it('blanks plus days never exceed 6 weeks', () => {
    for (let m = 1; m <= 12; m++) {
      const { blanks, days } = monthGrid(1405, m);
      expect(blanks + days).toBeLessThanOrEqual(42);
    }
  });
});

describe('shiftMonth / dateKey', () => {
  it('wraps across years', () => {
    expect(shiftMonth(1405, 12, 1)).toEqual({ year: 1406, month: 1 });
    expect(shiftMonth(1405, 1, -1)).toEqual({ year: 1404, month: 12 });
    expect(shiftMonth(1405, 8, 1)).toEqual({ year: 1405, month: 9 });
  });
  it('orders dates', () => {
    expect(dateKey({ year: 1405, month: 8, day: 2 })).toBeGreaterThan(dateKey({ year: 1405, month: 7, day: 30 }));
  });
});
