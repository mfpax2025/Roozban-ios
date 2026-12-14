/** 24-hour time picker (boards 02, 36–37): HH : MM boxes, 00–23 grid, 00–55 minute grid, keyboard mode. */
import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { localize, toLatin } from '../../core/format/digits';
import { getLanguage, t } from '../../i18n/t';
import { PickerDialog } from '../components/PickerDialog';
import { Icon } from '../icons/Icon';
import { shapes, spacing, typography, useTheme } from '../theme';

interface Props { hour: number; minute: number; onConfirm: (hour: number, minute: number) => void; onCancel: () => void }
const pad = (n: number) => String(n).padStart(2, '0');
const within = (s: string, max: number) => /^\d{1,2}$/.test(s) && Number(s) <= max;

export function TimePicker24({ hour, minute, onConfirm, onCancel }: Props) {
  const { colors } = useTheme();
  const fa = getLanguage() === 'fa';
  const [text, setText] = useState({ hour: pad(hour), minute: pad(minute) });
  const [field, setField] = useState<'hour' | 'minute'>('hour');
  const [keyboard, setKeyboard] = useState(false);
  const valid = within(text.hour, 23) && within(text.minute, 59);
  const box = (f: 'hour' | 'minute') => {
    const on = field === f;
    const style = [typography.displayMedium, { color: on ? colors.onPrimaryContainer : colors.onSurface, textAlign: 'center' as const }];
    return (
      <Pressable onPress={() => setField(f)} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={t(`time_picker_${f}_label`)}
        style={{ flex: 1, height: 72, borderRadius: shapes.small, justifyContent: 'center', backgroundColor: on ? colors.primaryContainer : colors.surfaceContainerHighest }}>
        {keyboard ? (
          <TextInput value={localize(text[f], fa)} keyboardType="number-pad" maxLength={2} selectTextOnFocus onFocus={() => setField(f)} accessibilityLabel={t(`time_picker_${f}_label`)}
            onChangeText={(v) => setText({ ...text, [f]: toLatin(v).replace(/\D/g, '') })} style={style} />
        ) : <Text style={style}>{localize(text[f], fa)}</Text>}
      </Pressable>
    );
  };
  const values = field === 'hour' ? Array.from({ length: 24 }, (_, i) => i) : Array.from({ length: 12 }, (_, i) => i * 5);
  return (
    <PickerDialog
      heading={t('time_picker_heading')} confirmDisabled={!valid} onCancel={onCancel} onConfirm={() => onConfirm(Number(text.hour), Number(text.minute))}
      extra={(
        <Pressable onPress={() => setKeyboard(!keyboard)} accessibilityRole="button" accessibilityLabel={t(keyboard ? 'time_picker_grid_toggle' : 'time_picker_keyboard_toggle')}
          style={{ width: spacing.minTouchTarget, height: spacing.minTouchTarget, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name={keyboard ? 'clock' : 'keyboard'} size={22} color={colors.onSurfaceVariant} />
        </Pressable>
      )}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        {box('hour')}
        <Text style={[typography.displayMedium, { color: colors.onSurface }]}>:</Text>
        {box('minute')}
      </View>
      {!keyboard && (
        <>
          <Text style={[typography.bodyMedium, { color: colors.onSurfaceVariant }]}>{t(`time_picker_${field}_grid_label`)}</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
            {values.map((v) => {
              const on = Number(text[field]) === v;
              return (
                <Pressable key={v} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={t(`time_picker_${field}_cd`, localize(pad(v), fa))}
                  onPress={() => { setText({ ...text, [field]: pad(v) }); if (field === 'hour') setField('minute'); }}
                  style={{ width: '16.66%', height: spacing.minTouchTarget, alignItems: 'center', justifyContent: 'center' }}>
                  <View style={{ width: 40, height: 40, borderRadius: shapes.pill, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? colors.primary : 'transparent' }}>
                    <Text style={[typography.bodyLarge, { color: on ? colors.onPrimary : colors.onSurface }]}>{localize(pad(v), fa)}</Text>
                  </View>
                </Pressable>
              );
            })}
          </View>
        </>
      )}
    </PickerDialog>
  );
}
