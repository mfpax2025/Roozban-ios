/** Totals card (boards 80/84): total, progress, paid / remaining / overdue-this-month / carried-over tiles. */
import { Text, View } from 'react-native';
import { group } from '../../core/format/amountText';
import type { MonthSummary } from '../../domain/finance/monthSummary';
import { getLanguage, t } from '../../i18n/t';
import { shapes, spacing, typography, useTheme } from '../theme';

export function TotalsCard({ s, forecast, month, name, thisName }: { s: MonthSummary; forecast: boolean; month: string; name: string; thisName: string }) {
  const { colors } = useTheme();
  const fa = getLanguage() === 'fa';
  const tile = (label: string, value: number | null, dot: string, note?: string, late = false) => (
    <View style={{ width: '48%', gap: 4 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', columnGap: 6 }}>
        <View style={{ width: 8, height: 8, borderRadius: shapes.pill, backgroundColor: late ? colors.error : dot }} />
        <Text style={[typography.bodyMedium, { color: late ? colors.error : colors.onSurfaceVariant }]}>{label}</Text>
      </View>
      <Text style={[typography.titleMedium, { color: late ? colors.error : colors.onSurface }]}>{value === null ? t('summary_dash') : group(value, fa)}</Text>
      {note !== undefined && <Text style={[typography.bodySmall, { color: colors.onSurfaceVariant }]}>{note}</Text>}
    </View>
  );
  return (
    <View style={{ gap: 12, padding: spacing.screenPadding, borderRadius: shapes.large, backgroundColor: colors.surfaceContainer }}>
      <Text style={[typography.bodyMedium, { color: colors.onSurfaceVariant }]}>{t(forecast ? 'summary_total_title_next' : 'summary_total_title_this', month)}</Text>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', columnGap: 8 }}>
        <Text style={[typography.headlineMedium, { color: colors.onSurface }]}>{group(s.total, fa)}</Text>
        <Text style={[typography.bodyMedium, { color: colors.onSurfaceVariant }]}>{t('fin_amount_unit')}</Text>
      </View>
      <View style={{ height: 8, borderRadius: shapes.pill, backgroundColor: colors.surfaceVariant, overflow: 'hidden', alignItems: 'flex-start' }}>
        <View style={{ height: 8, backgroundColor: colors.primary, width: `${s.total > 0 ? Math.round((s.paid / s.total) * 100) : 0}%` }} />
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 12 }}>
        {tile(t('summary_tile_paid'), s.paid, colors.primary)}
        {tile(t('summary_tile_remaining'), s.remaining, colors.outlineVariant)}
        {tile(t('summary_tile_overdue_this'), s.overdueThisMonth, colors.outlineVariant, t('summary_tile_overdue_this_note'), s.overdueThisMonth > 0)}
        {tile(t('summary_tile_carried'), s.carriedOverdue, colors.outlineVariant,
          s.carriedOverdue === null ? t('summary_tile_carried_unknown', thisName) : t('summary_tile_carried_note', name), (s.carriedOverdue ?? 0) > 0)}
      </View>
    </View>
  );
}
