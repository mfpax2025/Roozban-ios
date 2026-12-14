/** Outlined box with its label on the border (boards 20–33); tappable variant for date, time and day. */
import type { ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Icon, type IconName } from '../icons/Icon';
import { shapes, spacing, typography, useTheme } from '../theme';

interface Props { label?: string; error?: string; icon?: IconName; onPress?: () => void; a11y?: string; note?: string; children: ReactNode; minHeight?: number;
  /** Sayad ID «۱۶/۱۶» at the end of the helper line; `strongNote`: the «قسط بعدی» helper (board 166). */
  counter?: string; strongNote?: boolean }

export function BoxField({ label, error, icon, onPress, a11y, note, children, minHeight = spacing.primaryButtonHeight, counter, strongNote }: Props) {
  const { colors } = useTheme();
  const body = (
    <View style={{ minHeight, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, borderRadius: shapes.extraSmall, borderWidth: error ? 2 : 1, borderColor: error ? colors.error : colors.outline }}>
      <View style={{ flex: 1 }}>{children}</View>
      {(error || icon) && <Icon name={error ? 'alertCircle' : icon!} color={error ? colors.error : colors.onSurfaceVariant} size={22} />}
      {label && (
        <Text style={[typography.labelMedium, { position: 'absolute', top: -9, start: 12, paddingHorizontal: 4, backgroundColor: colors.background, color: error ? colors.error : colors.onSurfaceVariant }]}>{label}</Text>
      )}
    </View>
  );
  return (
    <View>
      {onPress ? <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={a11y ?? label}>{body}</Pressable> : body}
      {(error || note || counter) && (
        <View style={{ flexDirection: 'row', marginTop: 4, paddingHorizontal: 16 }}>
          <Text accessibilityLiveRegion={error ? 'polite' : 'none'} style={[strongNote && !error ? typography.labelLarge : typography.labelMedium, { flex: 1, color: error ? colors.error : strongNote ? colors.primary : colors.onSurfaceVariant }]}>{error ?? note}</Text>
          {counter && <Text style={[typography.labelMedium, { color: error ? colors.error : colors.onSurfaceVariant }]}>{counter}</Text>}
        </View>
      )}
    </View>
  );
}
