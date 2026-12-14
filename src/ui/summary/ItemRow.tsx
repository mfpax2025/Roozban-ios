/** One payment of the month (boards 82-83): status circle, title, status line, amount. */
import { Text, View } from 'react-native';
import { group } from '../../core/format/amountText';
import type { SummaryItem } from '../../domain/finance/monthSummary';
import { getLanguage } from '../../i18n/t';
import { Icon } from '../icons/Icon';
import { shapes, typography, useTheme } from '../theme';
import { rowStatus, rowTitle } from './summaryRows';

export function ItemRow({ i, today, zone }: { i: SummaryItem; today: number; zone: string }) {
  const { colors } = useTheme();
  const late = i.status === 'OVERDUE';
  const paid = i.status === 'PAID';
  const [bg, fg] = late ? [colors.errorContainer, colors.onErrorContainer] : paid ? [colors.primaryContainer, colors.onPrimaryContainer] : [colors.surfaceContainerHigh, colors.onSurfaceVariant];
  const status = rowStatus(i, today, zone);
  return (
    <View accessible accessibilityLabel={`${rowTitle(i)}، ${status}`} style={{ flexDirection: 'row', alignItems: 'center', columnGap: 12, minHeight: 68, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.outlineVariant }}>
      <View style={{ width: 44, height: 44, borderRadius: shapes.pill, alignItems: 'center', justifyContent: 'center', backgroundColor: bg }}>
        <Icon name={late ? 'alertCircle' : paid ? 'check' : 'clock'} size={22} color={fg} />
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={[typography.titleMedium, { color: colors.onSurface }]}>{rowTitle(i)}</Text>
        <Text style={[typography.labelMedium, { color: late ? colors.error : colors.onSurfaceVariant }]}>{status}</Text>
      </View>
      <Text style={[typography.titleSmall, { color: late ? colors.error : colors.onSurface }]}>{group(i.amount, getLanguage() === 'fa')}</Text>
    </View>
  );
}
