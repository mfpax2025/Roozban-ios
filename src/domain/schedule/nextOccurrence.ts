/**
 * NextOccurrence (Android v1.0 §6.2). Pure: the result is strictly after `after`, computed in `zone`.
 * Monthly clamps the day to the length of the candidate month.
 */
import { monthLength } from '../../core/jalali/jalali';
import { epochDayOf, fromLocal, jalaliOf, toLocal, weekDayOf } from '../../core/zone';
import type { LocalTime, Recurrence } from '../model/reminder';

export function nextOccurrence(rule: Recurrence, time: LocalTime, after: number, zone: string): number | null {
  const at = (day: number) => fromLocal(day, time.hour, time.minute, zone);
  const afterDay = toLocal(after, zone).epochDay;
  const firstAfter = (days: number[]) => days.map(at).find((t) => t > after) ?? null;
  const span = (from: number, count: number) => Array.from({ length: count }, (_, i) => from + i);

  switch (rule.kind) {
    case 'ONCE':
      return firstAfter([rule.date]);
    case 'DAILY':
      return firstAfter(span(Math.max(rule.startDate, afterDay), 3));
    case 'WEEKLY':
      return firstAfter(span(afterDay, 8).filter((day) => rule.days.has(weekDayOf(day))));
    case 'MONTHLY': {
      const start = jalaliOf(afterDay);
      const days = [0, 1, 2].map((k) => {
        const index = start.year * 12 + start.month - 1 + k;
        const year = Math.floor(index / 12);
        const month = (index % 12) + 1;
        return epochDayOf({ year, month, day: Math.min(rule.dayOfMonth, monthLength(year, month)) });
      });
      return firstAfter(days);
    }
  }
}
