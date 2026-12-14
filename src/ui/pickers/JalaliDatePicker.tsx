/** Jalali date picker (boards 34–35): Saturday-first grid, Friday in error color, today outlined, min date. */
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { localize } from '../../core/format/digits';
import { shortDate } from '../../core/format/jalaliText';
import { type JalaliDate, WEEK_DAY, dayOfWeek, toGregorian } from '../../core/jalali/jalali';
import { dateKey, monthGrid, shiftMonth } from '../../core/jalali/monthGrid';
import { getLanguage, t } from '../../i18n/t';
import { dateNames } from '../../notify/texts';
import { PickerDialog } from '../components/PickerDialog';
import { Icon } from '../icons/Icon';
import { shapes, spacing, typography, useTheme } from '../theme';

interface Props { value: JalaliDate; today: JalaliDate; min?: JalaliDate; onConfirm: (d: JalaliDate) => void; onCancel: () => void }
const CELL = '14.28%';

export function JalaliDatePicker({ value, today, min, onConfirm, onCancel }: Props) {
  const { colors } = useTheme();
  const fa = getLanguage() === 'fa';
  const [sel, setSel] = useState(value);
  const [view, setView] = useState({ year: value.year, month: value.month });
  const { blanks, days } = monthGrid(view.year, view.month);
  const names = dateNames();
  const blocked = (d: JalaliDate) => min !== undefined && dateKey(d) < dateKey(min);
  const nav = (delta: 1 | -1) => {
    const to = shiftMonth(view.year, view.month, delta);
    const off = blocked({ ...to, day: monthGrid(to.year, to.month).days });
    return (
      <Pressable onPress={() => setView(to)} disabled={off} accessibilityRole="button" accessibilityLabel={t(delta > 0 ? 'date_picker_next_month_cd' : 'date_picker_prev_month_cd')}
        style={{ width: spacing.minTouchTarget, height: spacing.minTouchTarget, alignItems: 'center', justifyContent: 'center', opacity: off ? 0.38 : 1 }}>
        <View style={{ transform: [{ scaleX: (delta > 0) === fa ? -1 : 1 }] }}><Icon name="chevron" size={20} color={colors.onSurfaceVariant} /></View>
      </Pressable>
    );
  };
  const cells: (number | null)[] = [...Array<null>(blanks).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)];
  return (
    <PickerDialog heading={t('date_picker_heading')} onConfirm={() => onConfirm(sel)} onCancel={onCancel}>
      <Text accessibilityLiveRegion="polite" style={[typography.headlineMedium, { color: colors.onSurface }]}>
        {`${names.weekdays[dayOfWeek(toGregorian(sel))]!} ${shortDate(sel, names, fa)}`}
      </Text>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Text style={[typography.labelLarge, { flex: 1, color: colors.onSurfaceVariant }]}>
          {t('date_picker_month_year', names.months[view.month - 1]!, localize(String(view.year), fa))}
        </Text>
        {nav(-1)}{nav(1)}
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
        {Array.from({ length: 7 }, (_, i) => (
          <Text key={`h${i}`} style={[typography.labelLarge, { width: CELL, textAlign: 'center', color: i === WEEK_DAY.FRI ? colors.error : colors.onSurface }]}>{t(`weekdays_short_${i}`)}</Text>
        ))}
        {cells.map((day, i) => {
          if (day === null) return <View key={`b${i}`} style={{ width: CELL, height: spacing.minTouchTarget }} />;
          const d = { ...view, day };
          const on = dateKey(d) === dateKey(sel);
          const off = blocked(d);
          const color = on ? colors.onPrimary : i % 7 === WEEK_DAY.FRI ? colors.error : colors.onSurface;
          return (
            <Pressable key={day} onPress={() => setSel(d)} disabled={off} accessibilityRole="button" accessibilityState={{ selected: on, disabled: off }}
              style={{ width: CELL, height: spacing.minTouchTarget, alignItems: 'center', justifyContent: 'center' }}>
              <View style={{ width: 40, height: 40, borderRadius: shapes.pill, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? colors.primary : 'transparent', borderWidth: !on && dateKey(d) === dateKey(today) ? 1 : 0, borderColor: colors.primary, opacity: off ? 0.38 : 1 }}>
                <Text style={[typography.bodyLarge, { color }]}>{localize(String(day), fa)}</Text>
              </View>
            </Pressable>
          );
        })}
      </View>
    </PickerDialog>
  );
}
