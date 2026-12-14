/** Month summary (Android v1.1 boards 80-87): this / next month switch, totals, received checks, categories, payments. */
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { toLocal } from '../../src/core/zone';
import { getLanguage, t } from '../../src/i18n/t';
import { dateNames } from '../../src/notify/texts';
import { ArchiveEmpty } from '../../src/ui/archive/ArchiveEmpty';
import { CATEGORIES, CATEGORY_ICON, categoryName, monthLabel } from '../../src/ui/archive/archiveText';
import { CategoryBar } from '../../src/ui/archive/CategoryBar';
import { Icon } from '../../src/ui/icons/Icon';
import { ItemRow } from '../../src/ui/summary/ItemRow';
import { ReceivedCard } from '../../src/ui/summary/ReceivedCard';
import { TotalsCard } from '../../src/ui/summary/TotalsCard';
import { useSummary } from '../../src/ui/summary/useSummary';
import { ymOf } from '../../src/ui/home/summaryText';
import { shapes, spacing, typography, useTheme } from '../../src/ui/theme';

export default function Summary() {
  const { colors } = useTheme();
  const fa = getLanguage() === 'fa';
  const { ym } = useLocalSearchParams<{ ym: string }>();
  const data = useSummary();
  const [picked, setPicked] = useState<0 | 1 | null>(null);
  const base = { flex: 1, backgroundColor: colors.background };
  if (!data) return <SafeAreaView style={base} />;
  const page = picked ?? (ym === ymOf(data.pages[1]) ? 1 : 0);
  const s = data.pages[page];
  const [label, name] = [(i: 0 | 1) => monthLabel(data.pages[i]), (i: 0 | 1) => dateNames().months[data.pages[i].month - 1]!];
  const today = toLocal(data.now, data.zone).epochDay;
  const max = Math.max(...CATEGORIES.map((c) => s.byCategory[c]));
  const segment = (i: 0 | 1) => (
    <Pressable key={i} onPress={() => setPicked(i)} accessibilityRole="tab" accessibilityState={{ selected: page === i }}
      style={{ flex: 1, height: 40, flexDirection: 'row', columnGap: 6, alignItems: 'center', justifyContent: 'center', backgroundColor: page === i ? colors.secondaryContainer : 'transparent' }}>
      {page === i && <Icon name="check" size={16} color={colors.onSecondaryContainer} />}
      <Text style={[typography.labelLarge, { color: page === i ? colors.onSecondaryContainer : colors.onSurface }]}>{t(i === 0 ? 'summary_tab_this' : 'summary_tab_next', label(i))}</Text>
    </Pressable>
  );
  return (
    <SafeAreaView style={base}>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 4 }}>
        <Pressable onPress={() => router.back()} accessibilityRole="button" accessibilityLabel={t('settings_back_cd')} style={{ width: spacing.minTouchTarget, height: spacing.minTouchTarget, alignItems: 'center', justifyContent: 'center' }}>
          <View style={{ transform: [{ scaleX: fa ? -1 : 1 }] }}><Icon name="arrowBack" size={24} color={colors.onSurface} /></View>
        </Pressable>
        <Text accessibilityRole="header" style={[typography.headlineSmall, { flex: 1, color: colors.onBackground }]}>{t('summary_title')}</Text>
      </View>
      <View accessibilityRole="tablist" style={{ flexDirection: 'row', marginHorizontal: spacing.screenPadding, height: 40, borderRadius: shapes.pill, borderWidth: 1, borderColor: colors.outline, overflow: 'hidden' }}>
        {segment(0)}{segment(1)}
      </View>
      {s.items.length === 0 ? (
        <ArchiveEmpty icon="wallet" title={t('summary_empty_title', name(page))} body={t('summary_empty_body')} action={t('summary_empty_cta')} onShowAll={() => router.push('/editor/new')} />
      ) : (
        <ScrollView contentContainerStyle={{ gap: 16, padding: spacing.screenPadding }}>
          <TotalsCard s={s} forecast={page === 1} month={label(page)} name={name(page)} thisName={name(0)} />
          <ReceivedCard s={s} name={name(page)} />
          <View style={{ gap: 16, padding: spacing.screenPadding, borderRadius: shapes.large, backgroundColor: colors.surfaceContainerLow }}>
            <Text accessibilityRole="header" style={[typography.titleSmall, { color: colors.onSurface }]}>{t('summary_category_title')}</Text>
            {CATEGORIES.map((c) => <CategoryBar key={c} label={categoryName(c)} value={s.byCategory[c]} max={max} icon={CATEGORY_ICON[c]} />)}
          </View>
          <Text accessibilityRole="header" style={[typography.titleSmall, { color: colors.primary }]}>{t('summary_list_title', name(page))}</Text>
          <View>{s.items.map((i) => <ItemRow key={`${i.paymentId === null ? 'projection' : 'payment'}:${i.paymentId ?? i.reminderId}:${i.dueEpochDay}`} i={i} today={today} zone={data.zone} />)}</View>
        </ScrollView>
      )}
    </SafeAreaView>
  );
}
