/** Modal dialog shell shared by the date and time pickers (boards 34–37): heading, body, actions. */
import type { ReactNode } from 'react';
import { Modal, Pressable, Text, View } from 'react-native';
import { t } from '../../i18n/t';
import { shapes, spacing, typography, useTheme } from '../theme';

interface Props {
  heading: string; children: ReactNode; extra?: ReactNode; confirmDisabled?: boolean;
  onConfirm: () => void; onCancel: () => void;
}

export function PickerDialog({ heading, children, extra, confirmDisabled, onConfirm, onCancel }: Props) {
  const { colors } = useTheme();
  const action = (label: string, onPress: () => void, off = false) => (
    <Pressable onPress={onPress} disabled={off} accessibilityRole="button" style={{ minHeight: spacing.minTouchTarget, paddingHorizontal: 16, justifyContent: 'center', opacity: off ? 0.38 : 1 }}>
      <Text style={[typography.labelLarge, { color: colors.primary }]}>{label}</Text>
    </Pressable>
  );
  return (
    <Modal transparent visible animationType="fade" onRequestClose={onCancel}>
      <View style={{ flex: 1, justifyContent: 'center', padding: spacing.screenPadding, backgroundColor: `rgba(0,0,0,${colors.scrimAlpha})` }}>
        <View accessibilityViewIsModal style={{ gap: 16, padding: 24, borderRadius: shapes.extraLarge, backgroundColor: colors.surfaceContainerHigh }}>
          <Text accessibilityRole="header" style={[typography.labelMedium, { color: colors.onSurfaceVariant }]}>{heading}</Text>
          {children}
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            {extra}
            <View style={{ flex: 1 }} />
            {action(t('time_picker_cancel'), onCancel)}
            {action(t('time_picker_confirm'), onConfirm, confirmDisabled)}
          </View>
        </View>
      </View>
    </Modal>
  );
}
