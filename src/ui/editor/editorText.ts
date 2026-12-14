/** Editor texts: day-of-month label (LD01), «زنگ بعدی» value, day-before line, error messages. */
import { localize } from '../../core/format/digits';
import { longDate, shortDate, timeText } from '../../core/format/jalaliText';
import { dayOfWeek, toGregorian } from '../../core/jalali/jalali';
import { jalaliOf, toLocal } from '../../core/zone';
import { LAST_DAY, type EditorError } from '../../domain/editor/draft';
import type { NoticeLine } from '../../domain/editor/finance';
import { getLanguage, t } from '../../i18n/t';
import { dateNames } from '../../notify/texts';

const persian = () => getLanguage() === 'fa';

/** One formatter for day 31 everywhere: «آخرین روز هر ماه»; others «روز ۱ هر ماه». */
export const dayOfMonthLabel = (day: number): string =>
  day === LAST_DAY ? t('day_last_label') : t('editor_day_of_month_value', localize(String(day), persian()));

/** «شنبه ۲۵ مهر ۱۴۰۵، ساعت ۰۸:۰۰»; no time → «هنوز زمانی مشخص نشده». */
export function nextRingValue(at: number | null, zone: string): string {
  if (at === null) return t('next_ring_none');
  const l = toLocal(at, zone);
  return t('editor_next_ring_value', longDate(jalaliOf(l.epochDay), dateNames(), persian()), timeText(l.hour, l.minute, persian()));
}

const NONE = { DAILY: 'notice_none_daily', LESS_THAN_DAY: 'fin_notice_less_than_day', MASTER_OFF: 'fin_notice_master_off' } as const;

/** Day-before line (v1.2 §7.2): «پنج‌شنبه ۳۰ مهر، ۰۹:۰۰», «خاموش — …» or the reason there is none. */
export function noticeText(line: NoticeLine, zone: string): string {
  if (!('at' in line)) return t(NONE[line.kind]);
  const l = toLocal(line.at, zone);
  const j = jalaliOf(l.epochDay);
  const day = `${dateNames().weekdays[dayOfWeek(toGregorian(j))]!} ${shortDate(j, dateNames(), persian())}`;
  return t(line.kind === 'ON' ? 'fin_notice_value' : 'fin_notice_off', day, timeText(l.hour, l.minute, persian()));
}

const KEYS: Record<EditorError, string> = {
  TITLE_REQUIRED: 'editor_error_title_required', TITLE_TOO_LONG: 'editor_error_title_too_long',
  DESCRIPTION_TOO_LONG: 'editor_error_description_too_long', WEEKLY_NO_DAY: 'editor_error_weekly_no_day',
  DAY_INVALID: 'editor_error_monthly_day_invalid', ONCE_IN_PAST: 'editor_error_once_in_past',
  AMOUNT_REQUIRED: 'fin_err_amount', TOTAL_INVALID: 'fin_err_total', PAID_BEFORE_INVALID: 'fin_err_paid_before',
  CHECK_NUMBER_DIGITS: 'fin_err_check_no', SAYAD_LENGTH: 'fin_err_sayad',
};
export const errorText = (e: EditorError): string => t(KEYS[e]);
