/** Finished-loan card (Android v1.6 §6.3): secondaryContainer, bank icon with a check badge, «پایان». */
import { Pressable, Text, View } from 'react-native';
import { localize } from '../../core/format/digits';
import { getLanguage, t } from '../../i18n/t';
import { Icon } from '../icons/Icon';
import { shapes, spacing, typography, useTheme } from '../theme';

interface Props { id: number; title: string; total: number; bank: string; onFinish: (id: number) => void }

export function FinishedCard({ id, title, total, bank, onFinish }: Props) {
  const { colors } = useTheme();
  return (
    <View
      accessible
      accessibilityLabel={title}
      style={{
        flexDirection: 'row', alignItems: 'center', columnGap: 12, borderRadius: shapes.medium,
        paddingVertical: spacing.cardPaddingVertical, paddingHorizontal: spacing.cardPaddingStart, backgroundColor: colors.secondaryContainer,
      }}
    >
      <View style={{ width: 40, height: 40, borderRadius: shapes.pill, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface }}>
        <Icon name="bank" color={colors.onSecondaryContainer} size={22} />
        <View style={{ position: 'absolute', end: -2, bottom: -2, borderRadius: shapes.pill, backgroundColor: colors.primary, padding: 2 }}>
          <Icon name="check" color={colors.onPrimary} size={10} />
        </View>
      </View>
      <View style={{ flex: 1, rowGap: 2 }}>
        <Text style={[typography.titleMedium, { color: colors.onSecondaryContainer }]}>{title}</Text>
        <Text style={[typography.bodySmall, { color: colors.onSecondaryContainer }]}>{t('finished_card_line', localize(String(total), getLanguage() === 'fa'))}</Text>
        {bank !== '' && <Text style={[typography.bodySmall, { color: colors.onSecondaryContainer }]}>{bank}</Text>}
      </View>
      <Pressable
        onPress={() => onFinish(id)}
        accessibilityRole="button"
        style={{ height: 40, paddingHorizontal: 20, borderRadius: shapes.pill, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primaryContainer }}
      >
        <Text style={[typography.labelLarge, { color: colors.onPrimaryContainer }]}>{t('finished_card_button')}</Text>
      </Pressable>
    </View>
  );
}
