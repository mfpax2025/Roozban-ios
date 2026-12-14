/** Texts for Home cards (Android boards 10, 16, 50–55): «امروز، ۰۸:۰۰», «قسط ۱۲ از ۳۶، بانک ملت». */
import { localize } from '../../core/format/digits';
import { shortDate, timeText } from '../../core/format/jalaliText';
import { fromLocal, jalaliOf, toLocal, weekDayOf } from '../../core/zone';
import type { Finance } from '../../domain/model/finance';
import type { Reminder } from '../../domain/model/reminder';
import { getLanguage, t } from '../../i18n/t';
import { dateNames } from '../../notify/texts';

const persian = () => getLanguage() === 'fa';

export const clock = (at: number, zone: string): string => {
  const l = toLocal(at, zone);
  return timeText(l.hour, l.minute, persian());
};

/** Today / tomorrow word, else weekday + day + month; then the time. */
export function whenText(at: number, now: number, zone: string): string {
  const [l, n] = [toLocal(at, zone), toLocal(now, zone)];
  const names = dateNames();
  const diff = l.epochDay - n.epochDay;
  const day = diff === 0 ? names.today : diff === 1 ? names.tomorrow
    : `${names.weekdays[weekDayOf(l.epochDay)]!} ${shortDate(jalaliOf(l.epochDay), names, persian())}`;
  return t('home_when_format', day, clock(at, zone));
}

export const weekdaysText = (r: Reminder): string => r.recurrence.kind !== 'WEEKLY' ? '' : [...r.recurrence.days].sort((a, b) => a - b).map((d) => t(`weekdays_long_${d}`)).join('، ');

/** Subtitle under the title; `number` = this installment's number. */
export function subtitle(f: Pick<Finance, 'category' | 'bank' | 'checkDirection' | 'checkNumber' | 'installmentTotal'>, number: number, freq: string): string {
  const digits = (n: number | string) => localize(String(n), persian());
  if (f.category === 'INSTALLMENT') {
    return f.installmentTotal === null ? t('fin_card_installment_line_no_total', digits(number), f.bank)
      : t('fin_card_installment_line', digits(number), digits(f.installmentTotal), f.bank);
  }
  if (f.category === 'CHECK') {
    return f.checkDirection === 'RECEIVED' ? t('fin_line_check_received') : t('fin_line_check_issued', f.bank, digits(f.checkNumber));
  }
  return t('fin_line_category_freq', t(`fin_category_${f.category.toLowerCase()}`), t(`frequency_${freq.toLowerCase()}`));
}

/** Time of a reminder row: its trigger; a spent Once keeps its date; a recurring one without next shows the time only. */
export function reminderWhen(r: Reminder, at: number | null, now: number, zone: string): string {
  if (at !== null) return whenText(at, now, zone);
  if (r.recurrence.kind === 'ONCE') return whenText(fromLocal(r.recurrence.date, r.time.hour, r.time.minute, zone), now, zone);
  return timeText(r.time.hour, r.time.minute, persian());
}

/** Snackbar after a snooze: «تعویق تا ساعت ۰۸:۲۰» / «تعویق تا فردا، ۰۸:۲۰». */
export function snoozedText(at: number, now: number, zone: string): string {
  const days = toLocal(at, zone).epochDay - toLocal(now, zone).epochDay;
  return t(days === 0 ? 'snooze_confirm_today' : 'snooze_confirm_tomorrow', clock(at, zone));
}
