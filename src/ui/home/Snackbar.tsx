/** Bottom snackbar (boards 14/15, 54/55): message + optional action, gone after 5 s. */
import { useEffect } from 'react';
import { Pressable, Text, View } from 'react-native';
import { shapes, spacing, typography, useTheme } from '../theme';
import type { Snack } from './useHome';

export function Snackbar({ snack, onDismiss }: { snack: Snack | null; onDismiss: () => void }) {
  const { colors } = useTheme();
  useEffect(() => {
    if (!snack) return;
    const timer = setTimeout(onDismiss, 5000); return () => clearTimeout(timer);
  }, [snack, onDismiss]);
  if (!snack) return null;
  return (
    <View
      accessibilityLiveRegion="polite"
      style={{
        position: 'absolute', start: spacing.screenPadding, end: spacing.screenPadding, bottom: spacing.screenPadding, minHeight: spacing.minTouchTarget,
        flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.screenPadding,
        borderRadius: shapes.extraSmall, backgroundColor: colors.inverseSurface,
      }}
    >
      <Text style={[typography.bodyMedium, { color: colors.inverseOnSurface }]}>{snack.message}</Text>
      {snack.action && (
        <Pressable
          accessibilityRole="button"
          onPress={() => { const run = snack.action!.run; onDismiss(); void run(); }}
          style={{ minHeight: spacing.minTouchTarget, justifyContent: 'center' }}
        >
          <Text style={[typography.labelLarge, { color: colors.inversePrimary }]}>{snack.action.label}</Text>
        </Pressable>
      )}
    </View>
  );
}
