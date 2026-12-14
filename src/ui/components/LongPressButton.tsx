/** Hold 1 s to confirm (Android v1.0 §10.3, C1, Y5): fill from the start edge; tap → hint; a11y action. */
import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Pressable, Text, View } from 'react-native';
import { dismissHaptic } from '../../feedback/confirm';
import { t } from '../../i18n/t';
import { motion, shapes, spacing, typography, useTheme } from '../theme';

export const HOLD_MS = 1000;

interface Props { label: string; onConfirm: () => void; outlined?: boolean; tapHint?: boolean }

export function LongPressButton({ label, onConfirm, outlined = false, tapHint = true }: Props) {
  const { colors } = useTheme();
  const [progress] = useState(() => new Animated.Value(0));
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const done = useRef(false);
  const [reduce, setReduce] = useState(false);
  const [tapped, setTapped] = useState(false);
  useEffect(() => {
    void AccessibilityInfo.isReduceMotionEnabled().then(setReduce);
    return () => void (timer.current && clearTimeout(timer.current));
  }, []);

  const confirm = () => {
    if (done.current) return;
    done.current = true;
    dismissHaptic();
    onConfirm();
  };
  const pressIn = () => {
    if (done.current) return;
    if (reduce) progress.setValue(1);
    else Animated.timing(progress, { toValue: 1, duration: HOLD_MS, easing: Easing.linear, useNativeDriver: false }).start();
    timer.current = setTimeout(confirm, HOLD_MS);
  };
  const pressOut = () => {
    if (timer.current) clearTimeout(timer.current);
    if (done.current) return;
    setTapped(true);
    progress.stopAnimation();
    if (reduce) progress.setValue(0);
    else Animated.timing(progress, { toValue: 0, duration: motion.short4, useNativeDriver: false }).start();
  };

  const fg = outlined ? colors.onSurface : colors.onPrimary;
  const width = progress.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] });
  const note = tapHint && tapped ? t('long_press_hint') : null;
  return (
    <View>
      <Pressable
        onPressIn={pressIn}
        onPressOut={pressOut}
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityHint={t('long_press_hint')}
        accessibilityActions={[{ name: 'activate', label }, { name: 'longpress', label }]}
        onAccessibilityAction={confirm}
        style={{
          height: spacing.primaryButtonHeight, borderRadius: shapes.pill, overflow: 'hidden', justifyContent: 'center',
          alignItems: 'center', backgroundColor: outlined ? colors.surface : colors.primary,
          borderWidth: outlined ? 1 : 0, borderColor: colors.outline,
        }}
      >
        <Animated.View
          testID="long-press-fill"
          style={{
            position: 'absolute', start: 0, top: 0, bottom: 0, width,
            backgroundColor: outlined ? colors.primaryContainer : colors.onPrimary, opacity: outlined ? 1 : 0.24,
          }}
        />
        <Text style={[typography.labelLarge, { color: fg }]}>{label}</Text>
      </Pressable>
      {note && (
        <Text style={[typography.bodySmall, { color: colors.onSurfaceVariant, textAlign: 'center', marginTop: 8 }]}>{note}</Text>
      )}
    </View>
  );
}
