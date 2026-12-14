/** Snooze bottom sheet (boards 100–113): presets, custom rows, note, confirm. */
import { useEffect, useState } from 'react';
import { AccessibilityInfo, Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { toLocal } from '../../core/zone';
import { afterDuration, atTime, type SnoozeContext } from '../../domain/schedule/snoozeOptions';
import { t } from '../../i18n/t';
import { shapes, spacing, typography, useTheme } from '../theme';
import { DurationPicker } from './DurationPicker';
import { clockText, confirmText, noteText, rows } from './snoozeRows';

interface Props { ctx: SnoozeContext; title: string; defaultMinutes: number; onConfirm: (at: number) => void; onCancel: () => void }

export function SnoozeSheet({ ctx, title, defaultMinutes, onConfirm, onCancel }: Props) {
  const { colors } = useTheme();
  const [picked, setPicked] = useState(String(defaultMinutes));
  const [dialog, setDialog] = useState<'duration' | 'time' | null>(null);
  const [reduce, setReduce] = useState(false);
  useEffect(() => void AccessibilityInfo.isReduceMotionEnabled().then(setReduce), []);
  const list = rows(ctx);
  const sel = list.find((r) => r.key === picked) ?? list[0]!;
  const line = (title: string, sub: string, onPress: () => void) => (
    <Pressable onPress={onPress} accessibilityRole="button" style={{ minHeight: 64, justifyContent: 'center', borderTopWidth: 1, borderColor: colors.outlineVariant }}>
      <Text style={[typography.titleSmall, { color: colors.onSurface }]}>{title}</Text>
      <Text style={[typography.bodySmall, { color: colors.onSurfaceVariant }]}>{sub}</Text>
    </Pressable>
  );
  const note = sel.target.note;
  const dur = dialog === 'duration';
  const picker = dialog && (
    <DurationPicker
      title={t(dur ? 'duration_dialog_title' : 'custom_snooze_heading')} zone={ctx.zone} maxHours={dur ? 24 : 23}
      subtitle={dur && ctx.originalAt !== null ? t('duration_dialog_subtitle', title, clockText(ctx.originalAt, ctx.zone)) : undefined}
      hours={dur ? 0 : toLocal(ctx.now, ctx.zone).hour} minutes={dur ? 30 : 0} range={dur ? t('duration_hour_range') : undefined}
      compute={(h, m) => (dur ? afterDuration(ctx, h, m) : atTime(ctx, h, m))} onConfirm={onConfirm} onCancel={() => setDialog(null)}
    />
  );
  return (
    <>
    <Modal transparent visible animationType={reduce ? 'none' : 'slide'} onRequestClose={onCancel}>
      <Pressable accessibilityLabel={t('time_picker_cancel')} onPress={onCancel} style={{ flex: 1, backgroundColor: `rgba(0,0,0,${colors.scrimAlpha})` }} />
      <View accessibilityViewIsModal accessibilityLabel={t('snooze_sheet_cd')} style={{ maxHeight: '90%', padding: spacing.screenPadding, backgroundColor: colors.surfaceContainerLow, borderTopStartRadius: shapes.extraLarge, borderTopEndRadius: shapes.extraLarge }}>
        <ScrollView>
          <Text accessibilityRole="header" style={[typography.titleMedium, { color: colors.onSurface, marginVertical: 12 }]}>{t('snooze_sheet_title')}</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {list.map((r) => {
              const on = r.key === sel.key;
              return (
                <Pressable
                  key={r.key} onPress={() => setPicked(r.key)} accessibilityRole="radio" accessibilityState={{ selected: on }}
                  style={{ width: '48.5%', padding: 12, borderRadius: shapes.small, borderWidth: on ? 2 : 1, borderColor: on ? colors.primary : colors.outlineVariant, backgroundColor: on ? colors.secondaryContainer : 'transparent' }}
                >
                  <Text style={[typography.titleSmall, { color: colors.onSurface }]}>{r.label}</Text>
                  <Text style={[typography.bodySmall, { color: colors.onSurfaceVariant }]}>{r.sub}</Text>
                </Pressable>
              );
            })}
          </View>
          {note && (
            <Text style={[typography.bodyMedium, { color: colors.onSurface, marginTop: 12, padding: 12, borderRadius: shapes.medium, backgroundColor: colors.surfaceContainer }]}>
              {noteText(note, ctx.zone)}
            </Text>
          )}
          <View style={{ marginTop: 12 }}>
            {line(t('snooze_duration_title'), t('snooze_duration_subtitle'), () => setDialog('duration'))}
            {line(t('snooze_time_title'), t('snooze_time_subtitle'), () => setDialog('time'))}
          </View>
          <Pressable
            onPress={() => onConfirm(sel.target.at)} accessibilityRole="button"
            style={{ marginTop: 12, height: spacing.primaryButtonHeight, borderRadius: shapes.pill, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' }}
          >
            <Text style={[typography.labelLarge, { color: colors.onPrimary }]}>{confirmText(sel.target, ctx.zone)}</Text>
          </Pressable>
        </ScrollView>
      </View>
    </Modal>
      {picker}
    </>
  );
}
