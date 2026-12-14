import { type JalaliDate, dayOfWeek, toGregorian } from '../jalali/jalali';
import { localize } from './digits';

/** Names come from the caller (i18n); core stays pure. Index 0 = Farvardin / Saturday. */
export interface DateNames {
  readonly months: readonly string[];
  readonly weekdays: readonly string[];
  readonly today: string;
  readonly tomorrow: string;
}

const two = (n: number): string => String(n).padStart(2, '0');

/** «شنبه ۲۵ مهر ۱۴۰۵» / "Sat 25 Mehr 1405". */
export function longDate(j: JalaliDate, names: DateNames, persian: boolean): string {
  const weekday = names.weekdays[dayOfWeek(toGregorian(j))]!;
  return `${weekday} ${shortDate(j, names, persian)} ${localize(String(j.year), persian)}`;
}

/** «۲۵ مهر» / "25 Mehr". */
export function shortDate(j: JalaliDate, names: DateNames, persian: boolean): string {
  return `${localize(String(j.day), persian)} ${names.months[j.month - 1]!}`;
}

/** Always 24-hour, two-digit: «۰۸:۳۰» / "08:30". */
export function timeText(hour: number, minute: number, persian: boolean): string {
  return localize(`${two(hour)}:${two(minute)}`, persian);
}

/** Today/Tomorrow word for offsets 0 and 1 (local epoch days); null otherwise. */
export function relativeDay(daysFromToday: number, names: DateNames): string | null {
  if (daysFromToday === 0) return names.today;
  return daysFromToday === 1 ? names.tomorrow : null;
}
