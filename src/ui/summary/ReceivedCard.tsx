/** Received-checks card (boards 80/84): dashed, never part of the expense total. */
import { Text, View } from 'react-native';
import { group } from '../../core/format/amountText';
import { shortDate } from '../../core/format/jalaliText';
import { jalaliOf, weekDayOf } from '../../core/zone';
import type { MonthSummary } from '../../domain/finance/monthSummary';
import { getLanguage, t } from '../../i18n/t';
import { dateNames } from '../../notify/texts';
import { Icon } from '../icons/Icon';
import { shapes, spacing, typography, useTheme } from '../theme';

export function ReceivedCard({ s, name }: { s: MonthSummary; name: string }) {
  const { colors } = useTheme();
  const fa = getLanguage() === 'fa';
  const names = dateNames();
  const line = s.items.filter((i) => !i.expense)
    .map((i) => t('summary_received_item', i.title, `${names.weekdays[weekDayOf(i.dueEpochDay)]!} ${shortDate(jalaliOf(i.dueEpochDay), names, fa)}`)).join('، ');
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', columnGap: 12, padding: spacing.screenPadding, borderRadius: shapes.large, borderWidth: 1, borderStyle: 'dashed', borderColor: colors.outline }}>
      <View style={{ width: 44, height: 44, borderRadius: shapes.pill, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.tertiaryContainer }}>
        <Icon name="wallet" size={22} color={colors.onTertiaryContainer} />
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={[typography.titleSmall, { color: colors.onSurface }]}>{t('summary_received_title')}</Text>
        <Text style={[typography.bodySmall, { color: colors.onSurfaceVariant }]}>{line || t('summary_received_empty', name)}</Text>
      </View>
      <View style={{ alignItems: 'flex-end', gap: 2 }}>
        <Text style={[typography.titleSmall, { color: colors.onSurface }]}>{group(s.receivedTotal, fa)}</Text>
        <Text style={[typography.labelMedium, { color: colors.onSurfaceVariant }]}>{t('summary_received_unit')}</Text>
      </View>
    </View>
  );
}
