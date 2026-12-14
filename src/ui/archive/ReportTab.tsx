/** «گزارش» tab (boards 200-203): total card, by-month and by-category bars, collected checks. One column. */
import { ScrollView, Text, View } from 'react-native';
import { group } from '../../core/format/amountText';
import { localize } from '../../core/format/digits';
import type { ArchiveReport } from '../../domain/finance/archiveReport';
import { getLanguage, t } from '../../i18n/t';
import { Icon, type IconName } from '../icons/Icon';
import { shapes, spacing, typography, useTheme } from '../theme';
import { CATEGORIES, CATEGORY_ICON, categoryName, monthLabel } from './archiveText';

export function ReportTab({ report }: { report: ArchiveReport }) {
  const { colors } = useTheme();
  const fa = getLanguage() === 'fa';
  const num = (n: number) => localize(String(n), fa);
  const heading = (text: string) => <Text accessibilityRole="header" style={[typography.titleSmall, { color: colors.onSurface, marginTop: 8 }]}>{text}</Text>;
  const bar = (key: string, label: string, value: number, max: number, icon?: IconName) => (
    <View key={key} style={{ flexDirection: 'row', alignItems: 'center', columnGap: 12 }}>
      <View style={{ flex: 1, gap: 6 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <Text style={[typography.bodyMedium, { color: colors.onSurface }]}>{label}</Text>
          <Text style={[typography.labelMedium, { color: colors.onSurface }]}>{group(value, fa)}</Text>
        </View>
        <View style={{ height: 4, borderRadius: shapes.pill, backgroundColor: colors.surfaceVariant }}>
          <View style={{ height: 4, borderRadius: shapes.pill, backgroundColor: colors.primary, width: `${max > 0 ? Math.round((value / max) * 100) : 0}%` }} />
        </View>
      </View>
      {icon && (
        <View style={{ width: 36, height: 36, borderRadius: shapes.pill, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.secondaryContainer }}>
          <Icon name={icon} size={18} color={colors.onSecondaryContainer} />
        </View>
      )}
    </View>
  );
  const maxMonth = Math.max(...report.months.map((m) => m.total));
  const maxCategory = Math.max(...CATEGORIES.map((c) => report.byCategory[c]));
  return (
    <ScrollView contentContainerStyle={{ gap: 16, padding: spacing.screenPadding }}>
      <View style={{ gap: 4, padding: 16, borderRadius: shapes.large, backgroundColor: colors.surfaceContainer }}>
        <Text style={[typography.bodyMedium, { color: colors.onSurfaceVariant }]}>{t('archive_total_label')}</Text>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', columnGap: 8 }}>
          <Text style={[typography.headlineMedium, { color: colors.onSurface }]}>{group(report.total, fa)}</Text>
          <Text style={[typography.bodyMedium, { color: colors.onSurfaceVariant }]}>{t('fin_amount_unit')}</Text>
        </View>
        <View style={{ flexDirection: 'row', columnGap: 12 }}>
          <Text style={[typography.bodyMedium, { color: colors.onSurfaceVariant }]}>{t('archive_report_count', num(report.count))}</Text>
          <Text style={[typography.bodyMedium, { color: colors.onSurfaceVariant }]}>{t('archive_report_late', num(report.lateCount))}</Text>
        </View>
      </View>
      {heading(t('archive_by_month_label'))}
      {report.months.map((m) => bar(`month:${m.year}-${m.month}`, monthLabel(m), m.total, maxMonth))}
      {heading(t('archive_by_category_label'))}
      {CATEGORIES.map((c) => bar(`category:${c}`, categoryName(c), report.byCategory[c], maxCategory, CATEGORY_ICON[c]))}
      {report.receivedCount > 0 && (
        <View style={{ flexDirection: 'row', alignItems: 'center', columnGap: 8, padding: 16, borderRadius: shapes.large, borderWidth: 1, borderStyle: 'dashed', borderColor: colors.outline }}>
          <Icon name="wallet" size={20} color={colors.primary} />
          <Text style={[typography.bodyMedium, { flex: 1, color: colors.onSurface }]}>
            {t('archive_received_label')}: {t('archive_received_value', group(report.receivedTotal, fa), num(report.receivedCount))}
          </Text>
        </View>
      )}
    </ScrollView>
  );
}
