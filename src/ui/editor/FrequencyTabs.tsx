/** Segmented control (frequency boards 20–27, category and check type 60–69) and weekday chips (boards 24–25; Saturday first, C4). */
import { Pressable, Text, View } from 'react-native';
import type { WeekDay } from '../../core/jalali/jalali';
import type { Frequency } from '../../domain/model/reminder';
import { t } from '../../i18n/t';
import { Fill } from '../components/Motion';
import { Icon } from '../icons/Icon';
import { typography, useTheme } from '../theme';

const ORDER: Frequency[] = ['ONCE', 'DAILY', 'WEEKLY', 'MONTHLY'];

export function FrequencyTabs({ value, onChange }: { value: Frequency; onChange: (f: Frequency) => void }) {
  return <Segmented options={ORDER} value={value} onChange={onChange} label={(f) => t(`frequency_${f.toLowerCase()}`)} />;
}

export function Segmented<T extends string>({ options, value, onChange, label }: { options: readonly T[]; value: T; onChange: (v: T) => void; label: (v: T) => string }) {
  const { colors } = useTheme();
  return (
    <View accessibilityRole="radiogroup" style={{ flexDirection: 'row', height: 40, borderRadius: 20, borderWidth: 1, borderColor: colors.outline, overflow: 'hidden' }}>
      {options.map((f, i) => {
        const on = f === value;
        return (
          <Pressable key={f} onPress={() => onChange(f)} accessibilityRole="radio" accessibilityState={{ selected: on }}
            style={{ flexGrow: 1, flexShrink: 1, paddingHorizontal: 8, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', columnGap: 6, borderStartWidth: i === 0 ? 0 : 1, borderColor: colors.outline, overflow: 'hidden' }}>
            <Fill on={on} color={colors.secondaryContainer} />
            {on && <Icon name="check" size={16} color={colors.onSecondaryContainer} />}
            <Text numberOfLines={1} style={[typography.labelLarge, { color: on ? colors.onSecondaryContainer : colors.onSurface }]}>{label(f)}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function WeekdayChips({ days, onToggle }: { days: ReadonlySet<WeekDay>; onToggle: (d: WeekDay) => void }) {
  const { colors } = useTheme();
  return (
    <View style={{ rowGap: 12 }}>
      <Text style={[typography.labelLarge, { color: colors.onSurface }]}>{t('editor_weekday_legend')}</Text>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        {([0, 1, 2, 3, 4, 5, 6] as const).map((d) => {
          const on = days.has(d);
          return (
            <Pressable key={d} onPress={() => onToggle(d)} accessibilityRole="checkbox" accessibilityLabel={t(`weekdays_long_${d}`)} accessibilityState={{ checked: on }} hitSlop={2}
              style={{ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', borderWidth: on ? 0 : 1, borderColor: colors.outline, backgroundColor: on ? colors.primary : 'transparent' }}>
              <Text style={[typography.titleMedium, { color: on ? colors.onPrimary : colors.onSurface }]}>{t(`weekdays_short_${d}`)}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
