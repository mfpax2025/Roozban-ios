/** «پرداخت‌ها» tab (boards 204-211): month groups with the expense total, rows newest due first, row menu. */
import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, SectionList, Text } from 'react-native';
import { group } from '../../core/format/amountText';
import { MAX_PHOTOS } from '../../domain/model/attachment';
import { getLanguage, t } from '../../i18n/t';
import { spacing, typography, useTheme } from '../theme';
import { PaymentRow } from './PaymentRow';
import { RowMenu } from './RowMenu';
import { monthLabel } from './archiveText';
import type { useArchive } from './useArchive';

type Archive = NonNullable<ReturnType<typeof useArchive>>;

export function PaymentsTab({ a }: { a: Archive }) {
  const { colors } = useTheme();
  const fa = getLanguage() === 'fa';
  const [menu, setMenu] = useState<{ id: number; pageY: number } | null>(null);
  const open = (id: number) => router.push(`/archive/payment/${id}` as never); // real id, never parsed from a key
  const sections = a.report.months.filter((m) => m.rows.length > 0).map((m) => ({ month: m, data: m.rows }));
  const target = menu && a.report.months.flatMap((m) => m.rows).find((p) => p.id === menu.id);
  const confirmUnmark = (id: number) => Alert.alert(t('unmark_confirm_title'), t('unmark_confirm_text'), [
    { text: t('time_picker_cancel'), style: 'cancel' },
    { text: t('unmark_confirm_ok'), onPress: () => void a.unmark(id) },
  ]);
  return (
    <>
      <SectionList
        sections={sections} keyExtractor={(p) => `payment:${p.id}`} contentContainerStyle={{ paddingHorizontal: spacing.screenPadding }}
        renderSectionHeader={({ section: { month } }) => (
          <Text accessibilityRole="header" style={[typography.titleSmall, { color: colors.primary, paddingTop: 12, paddingBottom: 4, backgroundColor: colors.background }]}>
            {`${monthLabel(month)} · ${group(month.total, fa)} ${t('fin_amount_unit')}`}
          </Text>
        )}
        renderItem={({ item }) => (
          <PaymentRow payment={item} photos={a.photoCounts.get(item.id) ?? 0} gone={a.reminderGone(item)} zone={a.d.clock.zone} onOpen={open} onMenu={(id, pageY) => setMenu({ id, pageY })} />
        )}
      />
      {menu && target && (
        <RowMenu pageY={menu.pageY} full={(a.photoCounts.get(menu.id) ?? 0) >= MAX_PHOTOS} onReceipt={() => { setMenu(null); a.openReceipt(menu.id); }} canUnmark={!a.reminderGone(target)} onClose={() => setMenu(null)}
          onDetails={() => { setMenu(null); open(menu.id); }} onUnmark={() => { setMenu(null); confirmUnmark(menu.id); }} />
      )}
    </>
  );
}
