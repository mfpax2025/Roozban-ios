/** Share text of the archive report (Android v1.1 §7.2, v1.4 §10 L1 and §12), pure. Texts come from i18n. */
import { group } from '../../core/format/amountText';
import { localize } from '../../core/format/digits';
import { type DateNames, shortDate } from '../../core/format/jalaliText';
import { jalaliOf, toLocal } from '../../core/zone';
import { type FinCategory, type Payment, isExpense } from '../model/finance';
import { type ArchiveReport, type YearMonth, isLate } from './archiveReport';

export interface ReportTexts {
  /** i18n `t()` over the `report_*` keys (src/i18n/strings/fa|en/report.ts). */
  readonly text: (key: string, ...args: string[]) => string;
  readonly names: DateNames;
  readonly categories: Readonly<Record<FinCategory, string>>; // in chip order
  readonly persian: boolean;
}

export function reportText(report: ArchiveReport, { text: t, names, categories, persian }: ReportTexts, zone: string) {
  const num = (n: number) => localize(String(n), persian);
  const amount = (n: number) => group(n, persian);
  const month = (m: YearMonth) => `${names.months[m.month - 1]!} ${num(m.year)}`;
  const day = (epochDay: number) => shortDate(jalaliOf(epochDay), names, persian);
  const chosen = (Object.keys(categories) as FinCategory[]).filter((c) => report.categories.has(c)).map((c) => categories[c]);
  const filter = chosen.length === 0 ? t('report_all_categories') : chosen.join(t('report_category_separator'));

  const row = (p: Payment) => {
    const title = p.installmentNumber !== null && p.installmentTotal !== null
      ? t('report_installment', p.title, num(p.installmentNumber), num(p.installmentTotal)) : p.title;
    const paidDay = toLocal(p.paidAt!, zone).epochDay;
    const args = [title, amount(p.amount), day(p.dueEpochDay), day(paidDay)];
    if (!isExpense(p.category, p.checkDirection)) return t('report_row_received', ...args);
    const late = isLate(p, zone) ? t('report_late', num(paidDay - p.dueEpochDay)) : '';
    return t('report_row', ...args) + late;
  };

  const head = [
    t('report_title'),
    t('report_range', month(report.from), month(report.to), filter),
    t('report_total', amount(report.total), num(report.count), num(report.lateCount)),
    ...(report.receivedCount > 0 ? [t('report_received', amount(report.receivedTotal), num(report.receivedCount))] : []),
  ];
  const blocks = report.months.map((m) =>
    m.rows.length === 0
      ? t('report_month_empty', month(m))
      : [t('report_month', month(m), amount(m.total)), ...m.rows.map(row)].join('\n'));
  return [head.join('\n'), ...blocks].join('\n\n');
}
