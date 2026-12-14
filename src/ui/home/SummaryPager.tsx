/** Home month pager (Android v1.6 §7, boards 50/51): this month / next-month forecast, dots, tap → summary. */
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import PagerView from 'react-native-pager-view';
import { localize } from '../../core/format/digits';
import type { MonthSummary } from '../../domain/finance/monthSummary';
import { getLanguage, t } from '../../i18n/t';
import { Icon } from '../icons/Icon';
import { Chip } from '../cards/parts';
import { GrowBar } from '../components/Motion';
import { shapes, spacing, typography, useTheme } from '../theme';
import { type PageView, pageView } from './summaryText';

function Progress({ value }: { value: number }) {
  const { colors } = useTheme();
  return (
    <View accessible accessibilityRole="progressbar" accessibilityLabel={t('summary_progress_cd')} accessibilityValue={{ min: 0, max: 100, now: Math.round(value * 100) }}
      style={{ height: 8, borderRadius: shapes.pill, backgroundColor: colors.surface, overflow: 'hidden', alignItems: 'flex-start' }}>
      <GrowBar fraction={value} height={8} color={colors.primary} />
    </View>
  );
}

function Page({ v, onHeight, onOpen }: { v: PageView; onHeight: (h: number) => void; onOpen: (ym: string) => void }) {
  const { colors } = useTheme();
  const persian = getLanguage() === 'fa';
  return (
    <View style={{ flex: 1 }}>
      <Pressable
        accessibilityRole="button" accessibilityLabel={v.cd} onPress={() => onOpen(v.ym)}
        onLayout={(e) => onHeight(e.nativeEvent.layout.height)}
        style={{ borderRadius: shapes.large, padding: spacing.screenPadding, rowGap: 8, backgroundColor: colors.primaryContainer }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', columnGap: 8, minHeight: 28 }}>
          <Text style={[typography.titleSmall, { color: colors.onPrimaryContainer, flex: 1 }]}>{v.title}</Text>
          {v.chip !== null && <Chip text={v.chip} bg={colors.errorContainer} fg={colors.onErrorContainer} />}
          <View style={persian ? { transform: [{ scaleX: -1 }] } : undefined}><Icon name="chevron" color={colors.onPrimaryContainer} size={20} /></View>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', columnGap: 8 }}>
          <Text style={[typography.headlineMedium, { color: colors.onPrimaryContainer }]}>{v.amount}</Text>
          <Text style={[typography.bodyMedium, { color: colors.onPrimaryContainer }]}>{t('fin_amount_unit')}</Text>
        </View>
        <Progress value={v.progress} />
        <Text style={[typography.bodySmall, { color: colors.onPrimaryContainer }]}>{v.caption}</Text>
      </Pressable>
    </View>
  );
}

export function SummaryPager({ pages, overdue, onOpen }: { pages: readonly [MonthSummary, MonthSummary]; overdue: number; onOpen: (ym: string) => void }) {
  const { colors } = useTheme();
  const [index, setIndex] = useState(0);
  const [heights, setHeights] = useState<number[]>([0, 0]);
  const persian = getLanguage() === 'fa';
  const views = [pageView(pages[0], 0, overdue), pageView(pages[1], 1, overdue)];
  const height = Math.max(...heights) || 160; // both pages get the taller one's height
  return (
    <View>
      <PagerView testID="summary-pager" style={{ height }} layoutDirection={persian ? 'rtl' : 'ltr'} initialPage={0} onPageSelected={(e) => setIndex(e.nativeEvent.position)}>
        {views.map((v, i) => (
          <Page key={v.ym} v={v} onOpen={onOpen} onHeight={(h) => setHeights((p) => (p[i] === h ? p : p.map((x, k) => (k === i ? h : x))))} />
        ))}
      </PagerView>
      <View accessible accessibilityLabel={t('summary_pager_dots_cd', localize(String(index + 1), persian), localize('2', persian))} style={{ flexDirection: 'row', justifyContent: 'center', columnGap: 8, marginTop: 8 }}>
        {[0, 1].map((i) => <View key={i} testID={`dot-${i}`} style={{ width: 6, height: 6, borderRadius: shapes.pill, backgroundColor: i === index ? colors.primary : colors.outlineVariant }} />)}
      </View>
    </View>
  );
}
