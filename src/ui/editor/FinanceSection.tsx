/** Editor financial section (boards 60–69, 164–167): category, amount, installment and check fields. */
import type { ComponentProps } from 'react';
import { Text, TextInput, View } from 'react-native';
import { group, words } from '../../core/format/amountText';
import { localize } from '../../core/format/digits';
import type { EditorError } from '../../domain/editor/draft';
import { type FinanceDraft, SAYAD_LENGTH, digitsOf } from '../../domain/editor/finance';
import type { CheckDirection, FinCategory } from '../../domain/model/finance';
import { getLanguage, t } from '../../i18n/t';
import { typography, useTheme } from '../theme';
import { BoxField } from './Field';
import { Segmented } from './FrequencyTabs';

const CATEGORIES: FinCategory[] = ['INSTALLMENT', 'CHECK', 'RENT', 'GENERAL'];
const DIRECTIONS: CheckDirection[] = ['ISSUED', 'RECEIVED'];
const AMOUNT_DIGITS = 12;
type TextKey = 'bank' | 'total' | 'paidBefore' | 'checkNumber' | 'counterparty';

interface Props {
  fin: FinanceDraft; setFin: (patch: Partial<FinanceDraft>) => void;
  err: (...which: EditorError[]) => string | undefined; next: { n: number; total: number } | null;
}

export function FinanceSection({ fin, setFin, err, next }: Props) {
  const { colors } = useTheme();
  const fa = getLanguage() === 'fa';
  const num = (n: number) => localize(String(n), fa);
  const field = (key: TextKey, extra: ComponentProps<typeof TextInput> = {}) => (
    <TextInput value={fin[key]} onChangeText={(v) => setFin({ [key]: v })} placeholderTextColor={colors.onSurfaceVariant}
      style={[typography.bodyLarge, { color: colors.onSurface, padding: 0 }]} {...extra} />
  );
  const numeric = { keyboardType: 'number-pad', selectTextOnFocus: true } as const;
  const legend = (key: string) => <Text style={[typography.labelLarge, { color: colors.onSurface }]}>{t(key)}</Text>;
  const amount = fin.amount === '' ? null : Number(digitsOf(fin.amount, AMOUNT_DIGITS));
  const sayad = digitsOf(fin.sayadId, SAYAD_LENGTH);
  return (
    <>
      <View style={{ gap: 8 }}>
        {legend('fin_category_legend')}
        <Segmented options={CATEGORIES} value={fin.category} onChange={(category) => setFin({ category })} label={(c) => t(`fin_category_${c.toLowerCase()}`)} />
      </View>
      <BoxField label={t('fin_amount_label')} error={err('AMOUNT_REQUIRED')} note={amount ? words(amount, fa) : undefined}>
        <View style={{ flexDirection: 'row', alignItems: 'center', columnGap: 8 }}>
          <TextInput value={amount === null ? '' : group(amount, fa)} onChangeText={(v) => setFin({ amount: digitsOf(v, AMOUNT_DIGITS) })} keyboardType="number-pad"
            accessibilityLabel={t('fin_amount_label')} style={[typography.titleMedium, { flex: 1, color: colors.onSurface, padding: 0 }]} />
          <Text style={[typography.bodyMedium, { color: colors.onSurfaceVariant }]}>{t('fin_amount_unit')}</Text>
        </View>
      </BoxField>
      {fin.category === 'INSTALLMENT' && (
        <>
          <BoxField label={t('fin_lender_label')}>{field('bank', { accessibilityLabel: t('fin_lender_label') })}</BoxField>
          <BoxField label={t('fin_installment_total_label')} error={err('TOTAL_INVALID')}>
            {field('total', { ...numeric, placeholder: t('fin_installment_total_placeholder'), accessibilityLabel: t('fin_installment_total_label') })}
          </BoxField>
          <BoxField label={t('fin_paid_before')} error={err('PAID_BEFORE_INVALID')} strongNote={next !== null}
            note={next ? t('fin_installment_next_helper', num(next.n), num(next.total)) : t('fin_installment_empty_hint')}>
            {field('paidBefore', { ...numeric, placeholder: t('fin_paid_before_placeholder'), accessibilityLabel: t('fin_paid_before') })}
          </BoxField>
        </>
      )}
      {fin.category === 'CHECK' && (
        <>
          <View style={{ gap: 8 }}>
            {legend('fin_check_type_legend')}
            <Segmented options={DIRECTIONS} value={fin.direction} onChange={(direction) => setFin({ direction })} label={(d) => t(`fin_check_direction_${d.toLowerCase()}`)} />
          </View>
          <View style={{ flexDirection: 'row', columnGap: 12 }}>
            <View style={{ flex: 1 }}>
              <BoxField label={t('fin_check_number_label')} error={err('CHECK_NUMBER_DIGITS')}>
                {field('checkNumber', { keyboardType: 'number-pad', accessibilityLabel: t('fin_check_number_label') })}
              </BoxField>
            </View>
            <View style={{ flex: 1 }}>
              <BoxField label={t('fin_bank_label')}>{field('bank', { accessibilityLabel: t('fin_bank_label') })}</BoxField>
            </View>
          </View>
          <BoxField label={t('fin_sayad_label')} error={err('SAYAD_LENGTH')} note={t('fin_sayad_helper')} counter={t('fin_sayad_counter', num(sayad.length))}>
            <TextInput value={localize(sayad.replace(/(\d{4})(?=\d)/g, '$1 '), fa)} onChangeText={(v) => setFin({ sayadId: digitsOf(v, SAYAD_LENGTH) })} keyboardType="number-pad"
              accessibilityLabel={t('fin_sayad_label')} style={[typography.titleMedium, { color: colors.onSurface, padding: 0 }]} />
          </BoxField>
          <BoxField label={t(`fin_party_label_${fin.direction.toLowerCase()}`)}>
            {field('counterparty', { placeholder: t('fin_field_optional_hint'), accessibilityLabel: t(`fin_party_label_${fin.direction.toLowerCase()}`) })}
          </BoxField>
        </>
      )}
    </>
  );
}
