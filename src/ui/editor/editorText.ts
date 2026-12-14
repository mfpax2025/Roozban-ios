/** Editor texts: day-of-month label (LD01), «زنگ بعدی» value, error messages. */
import { localize } from '../../core/format/digits';
import { longDate, timeText } from '../../core/format/jalaliText';
import { jalaliOf, toLocal } from '../../core/zone';
import { LAST_DAY, type EditorError } from '../../domain/editor/draft';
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

const KEYS: Record<EditorError, string> = {
  TITLE_REQUIRED: 'editor_error_title_required', TITLE_TOO_LONG: 'editor_error_title_too_long',
  DESCRIPTION_TOO_LONG: 'editor_error_description_too_long', WEEKLY_NO_DAY: 'editor_error_weekly_no_day',
  DAY_INVALID: 'editor_error_monthly_day_invalid', ONCE_IN_PAST: 'editor_error_once_in_past',
};
export const errorText = (e: EditorError): string => t(KEYS[e]);
