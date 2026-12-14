/** Top bar, range field, category chips and the report / payments tabs (boards 200-207). */
import { router } from 'expo-router';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { getLanguage, t } from '../../i18n/t';
import { Icon } from '../icons/Icon';
import { shapes, spacing, typography, useTheme } from '../theme';
import { CATEGORIES, categoryName, monthLabel } from './archiveText';
import type { ArchiveTab, useArchive } from './useArchive';

type Archive = NonNullable<ReturnType<typeof useArchive>>;

export function ArchiveHeader({ a, onPickRange }: { a: Archive; onPickRange: () => void }) {
  const { colors } = useTheme();
  const fa = getLanguage() === 'fa';
  const chip = (label: string, on: boolean, press: () => void) => (
    <Pressable key={label} onPress={press} accessibilityRole="button" accessibilityState={{ selected: on }}
      style={{ flexDirection: 'row', alignItems: 'center', columnGap: 6, height: 32, paddingHorizontal: 12, borderRadius: shapes.small, borderWidth: on ? 0 : 1, borderColor: colors.outline, backgroundColor: on ? colors.secondaryContainer : 'transparent' }}>
      {on && <Icon name="check" size={16} color={colors.onSecondaryContainer} />}
      <Text style={[typography.labelLarge, { color: on ? colors.onSecondaryContainer : colors.onSurfaceVariant }]}>{label}</Text>
    </Pressable>
  );
  const tab = (id: ArchiveTab, label: string) => (
    <Pressable key={id} onPress={() => a.setTab(id)} accessibilityRole="tab" accessibilityState={{ selected: a.tab === id }}
      style={{ flex: 1, height: 48, alignItems: 'center', justifyContent: 'center', borderBottomWidth: a.tab === id ? 3 : 0, borderBottomColor: colors.primary }}>
      <Text style={[typography.titleSmall, { color: a.tab === id ? colors.primary : colors.onSurfaceVariant }]}>{label}</Text>
    </Pressable>
  );
  const { from, to } = a.report;
  return (
    <View style={{ gap: 12 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 4 }}>
        <Pressable onPress={() => router.back()} accessibilityRole="button" accessibilityLabel={t('settings_back_cd')} style={{ width: spacing.minTouchTarget, height: spacing.minTouchTarget, alignItems: 'center', justifyContent: 'center' }}>
          <View style={{ transform: [{ scaleX: fa ? -1 : 1 }] }}><Icon name="arrowBack" size={24} color={colors.onSurface} /></View>
        </Pressable>
        <Text accessibilityRole="header" style={[typography.headlineSmall, { flex: 1, color: colors.onBackground }]}>{t('archive_title')}</Text>
        <Pressable onPress={() => void a.share()} disabled={a.empty} accessibilityRole="button" accessibilityState={{ disabled: a.empty }}
          style={{ flexDirection: 'row', alignItems: 'center', columnGap: 6, minHeight: spacing.minTouchTarget, paddingHorizontal: 12, opacity: a.empty ? 0.38 : 1 }}>
          <Icon name="share" size={18} color={colors.primary} />
          <Text style={[typography.labelLarge, { color: colors.primary }]}>{t('archive_share_action')}</Text>
        </Pressable>
      </View>
      <Pressable onPress={onPickRange} accessibilityRole="button" accessibilityLabel={t('archive_range_pick_cd')}
        style={{ marginHorizontal: spacing.screenPadding, minHeight: 56, flexDirection: 'row', alignItems: 'center', columnGap: 12, paddingHorizontal: 16, borderRadius: shapes.small, borderWidth: 1, borderColor: colors.outline }}>
        <Icon name="calendar" size={24} color={colors.onSurfaceVariant} />
        <Text style={[typography.bodyLarge, { flex: 1, color: colors.onSurface }]}>{t('archive_range_value', monthLabel(from), monthLabel(to))}</Text>
      </Pressable>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }} contentContainerStyle={{ columnGap: 8, paddingHorizontal: spacing.screenPadding }}>
        {chip(t('archive_chip_all'), a.categories.size === 0, a.clearCategories)}
        {CATEGORIES.map((c) => chip(categoryName(c), a.categories.has(c), () => a.toggleCategory(c)))}
      </ScrollView>
      <View accessibilityRole="tablist" style={{ flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: colors.outlineVariant }}>
        {tab('report', t('archive_tab_report'))}{tab('payments', t('archive_tab_payments'))}
      </View>
    </View>
  );
}
