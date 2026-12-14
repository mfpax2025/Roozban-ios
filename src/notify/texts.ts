/** Notification texts (TECHNICAL-iOS §7.1): Persian digits in fa, Latin in en. */
import { group } from '../core/format/amountText';
import { longDate, timeText } from '../core/format/jalaliText';
import { jalaliOf, toLocal } from '../core/zone';
import type { Reminder } from '../domain/model/reminder';
import { getLanguage, t } from '../i18n/t';

const list = (prefix: string, n: number) => Array.from({ length: n }, (_, i) => t(`${prefix}_${i}`));
const persian = () => getLanguage() === 'fa';
const amount = (r: Reminder) => group(r.finance!.amount, persian());

export const dateNames = () => ({ months: list('jalali_months', 12), weekdays: list('weekdays_long', 7), today: t('today'), tomorrow: t('tomorrow') });

/** [«شنبه ۲۵ مهر ۱۴۰۵», «۰۸:۳۰»] */
export function when(at: number, zone: string): [string, string] {
  const names = dateNames();
  const l = toLocal(at, zone);
  return [longDate(jalaliOf(l.epochDay), names, persian()), timeText(l.hour, l.minute, persian())];
}

/** «<date>، <time>»; financial «<amount> تومان · <date>، <time>». */
export const dueBody = (r: Reminder, at: number, zone: string): string =>
  r.finance ? t('notice_text', amount(r), ...when(at, zone)) : t('fin_notice_value', ...when(at, zone));

export const snoozeBody = (at: number, zone: string): string => t('notify_snoozed', when(at, zone)[1]);

export const noticeTexts = (r: Reminder, dueAt: number, received: boolean, zone: string) => ({
  title: t(received ? 'notice_title_received' : 'notice_title', r.title), body: dueBody(r, dueAt, zone),
});

export const keepAliveTexts = () => ({ title: t('app_name'), body: t('notify_keepalive') });
