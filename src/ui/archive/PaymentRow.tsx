/** One archive row (boards 204-207): category icon with paid badge, title, amount, chips, dates, receipts, menu, chevron. */
import { Pressable, Text, View } from 'react-native';
import { group } from '../../core/format/amountText';
import { localize } from '../../core/format/digits';
import { shortDate } from '../../core/format/jalaliText';
import { jalaliOf, toLocal } from '../../core/zone';
import { isLate } from '../../domain/finance/archiveReport';
import { type Payment, isExpense } from '../../domain/model/finance';
import { getLanguage, t } from '../../i18n/t';
import { dateNames } from '../../notify/texts';
import { AttachmentBadge, Chip } from '../cards/parts';
import { Icon } from '../icons/Icon';
import { shapes, spacing, typography, useTheme } from '../theme';
import { CATEGORY_ICON } from './archiveText';

interface Props {
  payment: Payment; photos: number; gone: boolean; zone: string;
  onOpen: (paymentId: number) => void; onMenu: (paymentId: number, pageY: number) => void;
}

export function PaymentRow({ payment: p, photos, gone, zone, onOpen, onMenu }: Props) {
  const { colors } = useTheme();
  const fa = getLanguage() === 'fa';
  const num = (n: number) => localize(String(n), fa);
  const received = !isExpense(p.category, p.checkDirection);
  const paidDay = toLocal(p.paidAt!, zone).epochDay;
  const names = dateNames();
  const dates = t(received ? 'archive_row_dates_received' : 'archive_row_dates', shortDate(jalaliOf(p.dueEpochDay), names, fa), shortDate(jalaliOf(paidDay), names, fa));
  const small = [typography.labelMedium, { color: colors.onSurfaceVariant }];
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 72, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.outlineVariant }}>
      <Pressable onPress={() => onOpen(p.id)} accessibilityRole="button" accessibilityLabel={p.title} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', columnGap: 12 }}>
        <View style={{ width: 44, height: 44 }}>
          <View style={{ flex: 1, borderRadius: shapes.pill, alignItems: 'center', justifyContent: 'center', backgroundColor: received ? colors.tertiaryContainer : colors.secondaryContainer }}>
            <Icon name={CATEGORY_ICON[p.category]} size={22} color={received ? colors.onTertiaryContainer : colors.onSecondaryContainer} />
          </View>
          <View style={{ position: 'absolute', bottom: -2, end: -2, width: 18, height: 18, borderRadius: shapes.pill, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primary }}>
            <Icon name="check" size={12} color={colors.onPrimary} />
          </View>
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', columnGap: 6 }}>
            <Text numberOfLines={1} style={[typography.titleMedium, { flexShrink: 1, color: colors.onSurface }]}>{p.title}</Text>
            <AttachmentBadge count={photos} />
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', columnGap: 8 }}>
            <Text style={[typography.titleSmall, { color: colors.onSurface }]}>{group(p.amount, fa)} {t('fin_amount_unit')}</Text>
            {received && <Chip text={t('archive_received')} />}
            {p.installmentNumber !== null && p.installmentTotal !== null && <Text style={small}>{t('archive_installment_sub', num(p.installmentNumber), num(p.installmentTotal))}</Text>}
            {!received && isLate(p, zone) && <Chip text={t('fin_days_late', num(paidDay - p.dueEpochDay))} bg={colors.tertiaryContainer} fg={colors.onTertiaryContainer} />}
          </View>
          <Text style={small}>{dates}</Text>
          {gone && <Text style={small}>{t('archive_row_note_deleted')}</Text>}
        </View>
      </Pressable>
      <Pressable onPress={(e) => onMenu(p.id, e.nativeEvent?.pageY ?? 200)} accessibilityRole="button" accessibilityLabel={`${t('payment_detail_more_cd')} ${p.title}`}
        style={{ width: spacing.minTouchTarget, height: spacing.minTouchTarget, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name="more" size={22} color={colors.onSurfaceVariant} />
      </Pressable>
      <View style={{ transform: [{ scaleX: fa ? -1 : 1 }] }}><Icon name="chevron" size={20} color={colors.onSurfaceVariant} /></View>
    </View>
  );
}
