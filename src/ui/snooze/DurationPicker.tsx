/** Two steppers + result line (boards 104–109); also the custom-time dialog (hours 0–23, until iOS-18's picker). */
import { useState } from 'react';
import { Modal, Pressable, Text, View } from 'react-native';
import { localize } from '../../core/format/digits';
import type { SnoozeTarget } from '../../domain/schedule/snoozeOptions';
import { getLanguage, t } from '../../i18n/t';
import { shapes, spacing, typography, useTheme } from '../theme';
import { clockText } from './snoozeRows';

export type Compute = (hours: number, minutes: number) => SnoozeTarget | 'INVALID' | 'TOO_LONG';
interface Props {
  title: string; subtitle?: string; maxHours: number; hours: number; minutes: number; zone: string;
  range?: string; compute: Compute; onConfirm: (at: number) => void; onCancel: () => void;
}

function Stepper(p: { kind: 'hour' | 'minute'; value: number; range?: string; set: (d: 1 | -1) => void }) {
  const { colors } = useTheme();
  const btn = (d: 1 | -1) => (
    <Pressable
      onPress={() => p.set(d)} accessibilityRole="button" accessibilityLabel={t(`duration_${p.kind}_${d > 0 ? 'inc' : 'dec'}_cd`)}
      style={{ width: spacing.minTouchTarget, height: spacing.minTouchTarget, borderRadius: shapes.pill, backgroundColor: colors.secondaryContainer, alignItems: 'center', justifyContent: 'center' }}
    >
      <Text style={[typography.titleLarge, { color: colors.onSecondaryContainer }]}>{d > 0 ? '+' : '−'}</Text>
    </Pressable>
  );
  return (
    <View style={{ flex: 1, alignItems: 'center', gap: 8, padding: 12, borderRadius: shapes.large, backgroundColor: colors.surfaceBright }}>
      <Text style={[typography.labelLarge, { color: colors.onSurface }]}>{t(`duration_${p.kind}_label`)}</Text>
      {btn(1)}
      <Text style={[typography.headlineMedium, { color: colors.onSurface }]}>{localize(String(p.value), getLanguage() === 'fa')}</Text>
      {btn(-1)}
      {p.range && <Text style={[typography.labelMedium, { color: colors.onSurfaceVariant }]}>{p.range}</Text>}
    </View>
  );
}

export function DurationPicker(p: Props) {
  const { colors } = useTheme();
  const [h, setH] = useState(p.hours);
  const [m, setM] = useState(p.minutes);
  const clamp = (v: number, d: number, max: number) => Math.min(max, Math.max(0, v + d));
  const result = p.compute(h, m);
  const ok = typeof result !== 'string';
  const text = (label: string, color: string, onPress: () => void, off = false) => (
    <Pressable onPress={onPress} disabled={off} accessibilityRole="button" style={{ minHeight: spacing.minTouchTarget, paddingHorizontal: 16, justifyContent: 'center', opacity: off ? 0.38 : 1 }}>
      <Text style={[typography.labelLarge, { color }]}>{label}</Text></Pressable>
  );
  return (
    <Modal transparent visible animationType="fade" onRequestClose={p.onCancel}>
      <View style={{ flex: 1, justifyContent: 'center', padding: spacing.screenPadding, backgroundColor: `rgba(0,0,0,${colors.scrimAlpha})` }}>
        <View accessibilityViewIsModal style={{ gap: 16, padding: 24, borderRadius: shapes.extraLarge, backgroundColor: colors.surfaceContainerHigh }}>
          <Text style={[typography.headlineSmall, { color: colors.onSurface }]}>{p.title}</Text>
          {p.subtitle && <Text style={[typography.bodyMedium, { color: colors.onSurfaceVariant }]}>{p.subtitle}</Text>}
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <Stepper kind="hour" value={h} range={p.range} set={(d) => setH(clamp(h, d, p.maxHours))} />
            <Stepper kind="minute" value={m} range={t('duration_minute_range')} set={(d) => setM(clamp(m, d * 5, 55))} />
          </View>
          <View style={{ padding: 12, borderRadius: shapes.medium, backgroundColor: colors.surfaceContainer }}>
            <Text accessibilityLiveRegion="polite" style={[typography.bodyMedium, { color: ok ? colors.onSurface : colors.error }]}>
              {ok ? t('duration_result', t(result.day === 0 ? 'today' : 'tomorrow'), clockText(result.at, p.zone)) : result === 'TOO_LONG' ? t('snooze_max') : ''}
            </Text>
          </View>
          <View style={{ flexDirection: 'row', justifyContent: 'flex-end' }}>
            {text(t('time_picker_cancel'), colors.primary, p.onCancel)}
            {text(t('custom_snooze_confirm'), colors.primary, () => ok && p.onConfirm(result.at), !ok)}
          </View>
        </View>
      </View>
    </Modal>
  );
}
