/** Archive texts shared by the header, the tabs and the share text (numbers come from the domain only). */
import { localize } from '../../core/format/digits';
import type { ArchiveReport, YearMonth } from '../../domain/finance/archiveReport';
import { reportText } from '../../domain/finance/reportText';
import type { FinCategory } from '../../domain/model/finance';
import { getLanguage, t } from '../../i18n/t';
import { dateNames } from '../../notify/texts';
import type { IconName } from '../icons/Icon';

/** Chip order (board 200). */
export const CATEGORIES: readonly FinCategory[] = ['INSTALLMENT', 'CHECK', 'RENT', 'GENERAL'];
export const CATEGORY_ICON: Record<FinCategory, IconName> = { INSTALLMENT: 'bank', CHECK: 'card', RENT: 'home', GENERAL: 'receipt' };
export const categoryName = (c: FinCategory) => t(`fin_category_${c.toLowerCase()}`);

export const monthLabel = (m: YearMonth) => `${dateNames().months[m.month - 1]!} ${localize(String(m.year), getLanguage() === 'fa')}`;

export const shareText = (report: ArchiveReport, zone: string) =>
  reportText(report, {
    text: t, names: dateNames(), persian: getLanguage() === 'fa',
    categories: Object.fromEntries(CATEGORIES.map((c) => [c, categoryName(c)])) as Record<FinCategory, string>,
  }, zone);

/** Empty report body: all categories, or the chosen ones (board 203). */
export const emptyReportBody = (report: ArchiveReport) =>
  report.categories.size === 0
    ? t('archive_report_empty_body_all', monthLabel(report.from), monthLabel(report.to))
    : t('archive_report_empty_body_category', CATEGORIES.filter((c) => report.categories.has(c)).map(categoryName).join(t('report_category_separator')), monthLabel(report.from), monthLabel(report.to));
