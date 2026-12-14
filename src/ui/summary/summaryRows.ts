/** Texts of one month-summary list row (boards 82-83); every number comes from the SummaryItem. */
import { localize } from '../../core/format/digits';
import { shortDate } from '../../core/format/jalaliText';
import { jalaliOf, weekDayOf } from '../../core/zone';
import type { SummaryItem } from '../../domain/finance/monthSummary';
import { getLanguage, t } from '../../i18n/t';
import { dateNames } from '../../notify/texts';
import { clock } from '../home/cardText';

export function rowTitle(i: SummaryItem): string {
  const fa = getLanguage() === 'fa';
  return i.installmentNumber !== null && i.installmentTotal !== null
    ? t('summary_row_installment_title', i.title, localize(String(i.installmentNumber), fa), localize(String(i.installmentTotal), fa)) : i.title;
}

export function rowStatus(i: SummaryItem, today: number, zone: string): string {
  const fa = getLanguage() === 'fa';
  const [names, day] = [dateNames(), jalaliOf(i.dueEpochDay)];
  if (i.status === 'PAID') return t('summary_row_paid_status', shortDate(day, names, fa));
  if (i.status === 'OVERDUE') return t('summary_row_overdue_status', t('fin_days_late', localize(String(today - i.dueEpochDay), fa)), shortDate(day, names, fa));
  if (i.status === 'DUE_TODAY') return t('summary_row_due_today_status', clock(i.dueAt, zone));
  return `${names.weekdays[weekDayOf(i.dueEpochDay)]!} ${shortDate(day, names, fa)}`;
}
