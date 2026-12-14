/** Texts and numbers of one pager page (Android v1.6 §7), taken only from MonthSummary. */
import { group } from '../../core/format/amountText';
import { localize } from '../../core/format/digits';
import type { MonthSummary } from '../../domain/finance/monthSummary';
import { getLanguage, t } from '../../i18n/t';
import { dateNames } from '../../notify/texts';

export interface PageView {
  ym: string; title: string; amount: string; caption: string; chip: string | null; progress: number; cd: string;
}

export const ymOf = (s: MonthSummary): string => `${s.year}-${String(s.month).padStart(2, '0')}`;

/** Page 0 shows the overdue chip (`overdue` = count of unpaid past-due rows); page 1 never does. */
export function pageView(s: MonthSummary, page: 0 | 1, overdue: number): PageView {
  const persian = getLanguage() === 'fa';
  const month = `${dateNames().months[s.month - 1]!} ${localize(String(s.year), persian)}`;
  const title = t(page === 0 ? 'summary_remaining_title' : 'summary_forecast_title', month);
  const amount = group(s.remaining, persian);
  return {
    ym: ymOf(s), title, amount, progress: s.total > 0 ? s.paid / s.total : 0,
    caption: t('summary_paid_of_total', group(s.paid, persian), group(s.total, persian)),
    chip: page === 0 && overdue > 0 ? t('fin_overdue_count', localize(String(overdue), persian)) : null,
    cd: t('summary_page_cd', title, amount),
  };
}
