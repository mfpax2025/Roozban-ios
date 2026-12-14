/** Day-of-month bottom sheet (boards 26–27, 220–221, v1.5 R9): 1–31 grid, «آخرین روز ماه» checkbox below it (stores 31). */
import { useState } from 'react';
import { Modal, Pressable, Text, View } from 'react-native';
import { localize } from '../../core/format/digits';
import { LAST_DAY } from '../../domain/editor/draft';
import { getLanguage, t } from '../../i18n/t';
import { Icon } from '../icons/Icon';
import { shapes, spacing, typography, useTheme } from '../theme';

interface Props { value: number; onConfirm: (day: number) => void; onCancel: () => void }

export function DayOfMonthSheet({ value, onConfirm, onCancel }: Props) {
  const { colors } = useTheme();
  const [day, setDay] = useState(value);
  const last = day === LAST_DAY;
  const digits = (n: number) => localize(String(n), getLanguage() === 'fa');
  const action = (label: string, onPress: () => void, filled = false) => (
    <Pressable onPress={onPress} accessibilityRole="button" style={{ minHeight: spacing.minTouchTarget, paddingHorizontal: 24, justifyContent: 'center', borderRadius: shapes.pill, backgroundColor: filled ? colors.primary : 'transparent' }}>
      <Text style={[typography.labelLarge, { color: filled ? colors.onPrimary : colors.primary }]}>{label}</Text>
    </Pressable>
  );
  return (
    <Modal transparent visible animationType="slide" onRequestClose={onCancel}>
      <View style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: `rgba(0,0,0,${colors.scrimAlpha})` }}>
        <View accessibilityViewIsModal style={{ gap: 12, padding: 24, borderTopStartRadius: shapes.extraLarge, borderTopEndRadius: shapes.extraLarge, backgroundColor: colors.surfaceContainerLow }}>
          <View style={{ alignSelf: 'center', width: 32, height: 4, borderRadius: 2, backgroundColor: colors.outlineVariant }} />
          <Text accessibilityRole="header" style={[typography.titleLarge, { color: colors.onSurface }]}>{t('day_of_month_sheet_title')}</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
            {Array.from({ length: LAST_DAY }, (_, i) => i + 1).map((n) => (
              <Pressable key={n} onPress={() => setDay(n)} accessibilityRole="button" accessibilityLabel={t('day_of_month_cd', digits(n))} accessibilityState={{ selected: n === day }}
                style={{ width: '14.28%', height: spacing.minTouchTarget, alignItems: 'center', justifyContent: 'center' }}>
                <View style={{ width: 40, height: 40, borderRadius: shapes.pill, alignItems: 'center', justifyContent: 'center', backgroundColor: n === day ? colors.primary : 'transparent' }}>
                  <Text style={[typography.bodyLarge, { color: n === day ? colors.onPrimary : colors.onSurface }]}>{digits(n)}</Text>
                </View>
              </Pressable>
            ))}
          </View>
          <Pressable onPress={() => setDay(last ? LAST_DAY - 1 : LAST_DAY)} accessibilityRole="checkbox" accessibilityState={{ checked: last }}
            style={{ minHeight: spacing.minTouchTarget, flexDirection: 'row', alignItems: 'center', columnGap: 12 }}>
            <View style={{ width: 24, height: 24, borderRadius: shapes.extraSmall, alignItems: 'center', justifyContent: 'center', borderWidth: last ? 0 : 2, borderColor: colors.onSurfaceVariant, backgroundColor: last ? colors.primary : 'transparent' }}>
              {last && <Icon name="check" size={16} color={colors.onPrimary} />}
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[typography.titleMedium, { color: colors.onSurface }]}>{t('day_last_option')}</Text>
              <Text style={[typography.bodySmall, { color: colors.onSurfaceVariant }]}>{t('day_of_month_helper')}</Text>
            </View>
          </Pressable>
          <View style={{ flexDirection: 'row', columnGap: 8 }}>
            <Icon name="info" size={16} color={colors.onSurfaceVariant} />
            <Text style={[typography.bodySmall, { flex: 1, color: colors.onSurfaceVariant }]}>{t('editor_monthly_helper')}</Text>
          </View>
          <View style={{ flexDirection: 'row', columnGap: 8 }}>
            {action(t('time_picker_confirm'), () => onConfirm(day), true)}
            {action(t('time_picker_cancel'), onCancel)}
          </View>
        </View>
      </View>
    </Modal>
  );
}
