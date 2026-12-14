/** Label, amount and a thin proportional bar, optional category icon (archive report and month summary). */
import { Text, View } from 'react-native';
import { group } from '../../core/format/amountText';
import { getLanguage } from '../../i18n/t';
import { Icon, type IconName } from '../icons/Icon';
import { shapes, typography, useTheme } from '../theme';

export function CategoryBar({ label, value, max, icon }: { label: string; value: number; max: number; icon?: IconName }) {
  const { colors } = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', columnGap: 12 }}>
      <View style={{ flex: 1, gap: 6 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <Text style={[typography.bodyMedium, { color: colors.onSurface }]}>{label}</Text>
          <Text style={[typography.labelMedium, { color: colors.onSurface }]}>{group(value, getLanguage() === 'fa')}</Text>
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
}
