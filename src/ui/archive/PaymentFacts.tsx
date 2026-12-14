/** Payment detail hero and facts card (boards 134-137): everything comes from the payment snapshot. */
import { Text, View } from 'react-native';
import { group } from '../../core/format/amountText';
import { localize } from '../../core/format/digits';
import { longDate, timeText } from '../../core/format/jalaliText';
import { jalaliOf, toLocal } from '../../core/zone';
import { isLate } from '../../domain/finance/archiveReport';
import { type Payment, isExpense } from '../../domain/model/finance';
import { getLanguage, t } from '../../i18n/t';
import { dateNames } from '../../notify/texts';
import { Chip } from '../cards/parts';
import { Icon } from '../icons/Icon';
import { shapes, typography, useTheme } from '../theme';
import { CATEGORY_ICON, categoryName, monthLabel } from './archiveText';

export function PaymentFacts({ p, zone }: { p: Payment; zone: string }) {
  const { colors } = useTheme();
  const fa = getLanguage() === 'fa';
  const received = !isExpense(p.category, p.checkDirection);
  const paid = toLocal(p.paidAt!, zone);
  const late = isLate(p, zone);
  const [names, ink] = [dateNames(), { color: colors.onSurface }];
  const category = p.frequency ? t('payment_detail_category_value', categoryName(p.category), t(`frequency_${p.frequency.toLowerCase()}`)) : categoryName(p.category);
  const facts: [string, string][] = [
    ...(p.installmentNumber !== null && p.installmentTotal !== null ? [[t('payment_detail_fact_installment_no'), t('archive_installment_sub', localize(String(p.installmentNumber), fa), localize(String(p.installmentTotal), fa))] as [string, string]] : []),
    [t('payment_detail_fact_due'), longDate(jalaliOf(p.dueEpochDay), names, fa)],
    [t('payment_detail_fact_paid'), t('payment_detail_paid_value', longDate(jalaliOf(paid.epochDay), names, fa), timeText(paid.hour, paid.minute, fa))],
    [t('payment_detail_fact_status'), late ? t('fin_days_late', localize(String(paid.epochDay - p.dueEpochDay), fa)) : t('payment_detail_on_time')],
    ...(p.bank ? [[t(p.category === 'CHECK' ? 'fin_bank_label' : 'fin_lender_label'), p.bank] as [string, string]] : []),
    ...(p.checkNumber ? [[t('fin_check_number_label'), localize(p.checkNumber, fa)] as [string, string]] : []),
    ...(p.sayadId ? [[t('fin_sayad_label'), localize(p.sayadId, fa)] as [string, string]] : []),
    ...(p.counterparty ? [[t(p.checkDirection === 'RECEIVED' ? 'fin_party_label_received' : 'fin_party_label_issued'), p.counterparty] as [string, string]] : []),
    [t('fin_category_legend'), category],
  ];
  return (
    <View style={{ gap: 16 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', columnGap: 16 }}>
        <View style={{ width: 56, height: 56 }}>
          <View style={{ flex: 1, borderRadius: shapes.pill, alignItems: 'center', justifyContent: 'center', backgroundColor: received ? colors.tertiaryContainer : colors.secondaryContainer }}>
            <Icon name={CATEGORY_ICON[p.category]} size={28} color={received ? colors.onTertiaryContainer : colors.onSecondaryContainer} />
          </View>
          <View style={{ position: 'absolute', bottom: -2, end: -2, width: 20, height: 20, borderRadius: shapes.pill, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primary }}>
            <Icon name="check" size={14} color={colors.onPrimary} />
          </View>
        </View>
        <View style={{ flex: 1, gap: 4 }}>
          <Text accessibilityRole="header" style={[typography.headlineSmall, ink]}>{p.title}</Text>
          <Text style={[typography.titleLarge, ink]}>{group(p.amount, fa)} <Text style={[typography.labelLarge, { color: colors.onSurfaceVariant }]}>{t('fin_amount_unit')}</Text></Text>
        </View>
      </View>
      <View style={{ flexDirection: 'row', columnGap: 8 }}>
        <Chip text={monthLabel(jalaliOf(p.dueEpochDay))} bg={colors.surfaceVariant} fg={colors.onSurfaceVariant} />
        <Chip text={t(received ? 'collected' : 'fin_paid')} bg={colors.primaryContainer} fg={colors.onPrimaryContainer} />
      </View>
      <View style={{ borderRadius: shapes.large, paddingHorizontal: 16, backgroundColor: colors.surfaceContainer }}>
        {facts.map(([label, value], i) => (
          <View key={label} style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', columnGap: 12, minHeight: 48, borderTopWidth: i === 0 ? 0 : 1, borderTopColor: colors.outlineVariant }}>
            <Text style={[typography.bodyMedium, { color: colors.onSurfaceVariant }]}>{label}</Text>
            <Text style={[typography.titleSmall, ink, { flexShrink: 1 }]}>{value}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}
