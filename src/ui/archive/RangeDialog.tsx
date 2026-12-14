/** Month-range dialog (boards 200–207): from and to month steppers; confirm only while from <= to. */
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { shiftMonth } from '../../core/jalali/monthGrid';
import type { YearMonth } from '../../domain/finance/archiveReport';
import { getLanguage, t } from '../../i18n/t';
import { PickerDialog } from '../components/PickerDialog';
import { Icon } from '../icons/Icon';
import { spacing, typography, useTheme } from '../theme';
import { monthLabel } from './archiveText';

interface Range { from: YearMonth; to: YearMonth }
interface Props { value: Range; onConfirm: (r: Range) => void; onCancel: () => void }
const key = (m: YearMonth) => m.year * 12 + m.month;

export function RangeDialog({ value, onConfirm, onCancel }: Props) {
  const { colors } = useTheme();
  const fa = getLanguage() === 'fa';
  const [r, setR] = useState(value);
  const row = (side: 'from' | 'to', label: string) => {
    const step = (delta: 1 | -1) => (
      <Pressable onPress={() => setR({ ...r, [side]: shiftMonth(r[side].year, r[side].month, delta) })} accessibilityRole="button"
        accessibilityLabel={`${label} ${t(delta > 0 ? 'date_picker_next_month_cd' : 'date_picker_prev_month_cd')}`}
        style={{ width: spacing.minTouchTarget, height: spacing.minTouchTarget, alignItems: 'center', justifyContent: 'center' }}>
        <View style={{ transform: [{ scaleX: (delta > 0) === fa ? -1 : 1 }] }}><Icon name="chevron" size={20} color={colors.onSurfaceVariant} /></View>
      </Pressable>
    );
    return (
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Text style={[typography.labelLarge, { width: 40, color: colors.onSurfaceVariant }]}>{label}</Text>
        <Text style={[typography.titleMedium, { flex: 1, color: colors.onSurface }]}>{monthLabel(r[side])}</Text>
        {step(-1)}{step(1)}
      </View>
    );
  };
  return (
    <PickerDialog heading={t('archive_range_label')} confirmDisabled={key(r.from) > key(r.to)} onConfirm={() => onConfirm(r)} onCancel={onCancel}>
      {row('from', t('archive_range_from'))}
      {row('to', t('archive_range_to'))}
    </PickerDialog>
  );
}
