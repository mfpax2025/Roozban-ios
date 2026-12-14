import { type JalaliDate, dayOfWeek, monthLength, toGregorian } from './jalali';

/** Saturday-first month grid: `blanks` empty cells (0 = Saturday … 6 = Friday) then `days` cells. */
export function monthGrid(year: number, month: number): { blanks: number; days: number } {
  return { blanks: dayOfWeek(toGregorian({ year, month, day: 1 })), days: monthLength(year, month) };
}

export function shiftMonth(year: number, month: number, delta: 1 | -1): { year: number; month: number } {
  const index = year * 12 + (month - 1) + delta;
  return { year: Math.floor(index / 12), month: (index % 12) + 1 };
}

/** Sortable key for comparing Jalali dates. */
export const dateKey = (j: JalaliDate): number => j.year * 10000 + j.month * 100 + j.day;
