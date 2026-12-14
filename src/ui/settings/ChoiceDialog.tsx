/** Single-choice dialog: a title and radio rows; tapping a row picks it and closes. */
import { Modal, Pressable, Text, View } from 'react-native';
import { t } from '../../i18n/t';
import { shapes, spacing, typography, useTheme } from '../theme';

export interface Choice<T> { value: T; label: string }
interface Props<T> { title: string; options: readonly Choice<T>[]; value: T; note?: string; onPick: (v: T) => void; onClose: () => void }

export function ChoiceDialog<T extends string | number>({ title, options, value, note, onPick, onClose }: Props<T>) {
  const { colors } = useTheme();
  return (
    <Modal transparent visible animationType="fade" onRequestClose={onClose}>
      <View style={{ flex: 1, justifyContent: 'center', padding: spacing.screenPadding, backgroundColor: `rgba(0,0,0,${colors.scrimAlpha})` }}>
        <View accessibilityViewIsModal style={{ padding: 24, borderRadius: shapes.extraLarge, backgroundColor: colors.surfaceContainerHigh }}>
          <Text accessibilityRole="header" style={[typography.headlineSmall, { color: colors.onSurface, marginBottom: 8 }]}>{title}</Text>
          {options.map((o) => (
            <Pressable key={String(o.value)} onPress={() => onPick(o.value)} accessibilityRole="radio" accessibilityState={{ selected: o.value === value }}
              style={{ flexDirection: 'row', alignItems: 'center', columnGap: 12, minHeight: spacing.minTouchTarget }}>
              <View style={{ width: 20, height: 20, borderRadius: shapes.pill, borderWidth: 2, borderColor: o.value === value ? colors.primary : colors.onSurfaceVariant, alignItems: 'center', justifyContent: 'center' }}>
                {o.value === value && <View style={{ width: 10, height: 10, borderRadius: shapes.pill, backgroundColor: colors.primary }} />}
              </View>
              <Text style={[typography.bodyLarge, { color: colors.onSurface }]}>{o.label}</Text>
            </Pressable>
          ))}
          {note ? <Text style={[typography.bodySmall, { color: colors.onSurfaceVariant, marginTop: 8 }]}>{note}</Text> : null}
          <Pressable onPress={onClose} accessibilityRole="button" style={{ alignSelf: 'flex-end', minHeight: spacing.minTouchTarget, justifyContent: 'center', paddingHorizontal: 16 }}>
            <Text style={[typography.labelLarge, { color: colors.primary }]}>{t('time_picker_cancel')}</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}
