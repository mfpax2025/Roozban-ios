/** Home (Android boards 10–17, 50–55): header, sections finished → overdue → today → upcoming → disabled, snackbars. */
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import Constants from 'expo-constants';
import { useEffect, useState } from 'react';
import Animated, { FadeIn, FadeOut, LinearTransition } from 'react-native-reanimated';
import { Pressable, SectionList, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { readSettings, writeSetting } from '../src/data/settings';
import { t } from '../src/i18n/t';
import { when } from '../src/notify/texts';
import { Icon } from '../src/ui/icons/Icon';
import { HomeCard } from '../src/ui/home/HomeCard';
import { SummaryPager } from '../src/ui/home/SummaryPager';
import { LoanFinishedDialog } from '../src/ui/components/LoanFinishedDialog';
import { WhatsNewDialog } from '../src/ui/components/WhatsNewDialog';
import { Snackbar } from '../src/ui/home/Snackbar';
import { snoozedText } from '../src/ui/home/cardText';
import { useHome } from '../src/ui/home/useHome';
import { SnoozeSheet } from '../src/ui/snooze/SnoozeSheet';
import { motion, shapes, spacing, typography, useReduceMotion, useTheme } from '../src/ui/theme';

export default function Home() {
  const { colors } = useTheme();
  const h = useHome();
  const reduce = useReduceMotion();
  const { snoozedUntil, snooze } = useLocalSearchParams<{ snoozedUntil?: string; snooze?: string }>();
  const { data } = h;
  const [newSeen, setNewSeen] = useState(false);
  useEffect(() => { // «تعویق تا …» after a notification's default snooze; ?snooze=<id> opens the sheet
    if (data && snoozedUntil) {
      h.say(snoozedText(Number(snoozedUntil), data.now, data.zone));
      router.setParams({ snoozedUntil: undefined });
    }
    if (data && snooze) {
      void h.openSnooze(Number(snooze));
      router.setParams({ snooze: undefined });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [!!data, snoozedUntil, snooze]);
  const settings = readSettings();
  if (!settings.onboardingDone) return <Redirect href="/onboarding" />;
  const version = Constants.expoConfig?.version ?? '1.0.0';
  const dismissNew = () => { writeSetting('lastSeenVersion', version); setNewSeen(true); };

  const footer = (
    <View style={{ paddingBottom: spacing.listBottomPadding }}>
      <Pressable onPress={() => router.push('/onboarding?mode=recheck')} accessibilityRole="button" style={{ marginTop: 12, minHeight: spacing.minTouchTarget, justifyContent: 'center', alignItems: 'center' }}>
        <Text style={[typography.labelLarge, { color: colors.primary }]}>{t('settings_recheck_button')}</Text>
      </Pressable>
    </View>
  );
  const newReminder = () => router.push('/editor/new');
  const today = data ? when(data.now, data.zone)[0] : '';
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingStart: spacing.screenPadding, paddingEnd: 4, paddingVertical: 12 }}>
        <View style={{ flex: 1 }}>
          <Text accessibilityRole="header" style={[typography.headlineSmall, { color: colors.onBackground }]}>{t('app_name')}</Text>
          <Text style={[typography.bodyMedium, { color: colors.onSurfaceVariant }]}>{today}</Text>
        </View>
        <Pressable onPress={() => router.push('/archive')} accessibilityRole="button" accessibilityLabel={t('home_archive_cd')} style={{ width: spacing.minTouchTarget, height: spacing.minTouchTarget, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="archive" size={24} color={colors.onSurfaceVariant} />
        </Pressable>
        <Pressable onPress={() => router.push('/settings')} accessibilityRole="button" accessibilityLabel={t('home_settings_cd')} style={{ width: spacing.minTouchTarget, height: spacing.minTouchTarget, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="settings" size={24} color={colors.onSurfaceVariant} />
        </Pressable>
      </View>
      {data?.empty ? (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: spacing.screenPadding * 2, rowGap: 12 }}>
          <View style={{ width: 168, height: 168, borderRadius: shapes.pill, backgroundColor: colors.surfaceContainer, alignItems: 'center', justifyContent: 'center' }}>
            <View style={{ width: 112, height: 112, borderRadius: shapes.pill, backgroundColor: colors.primaryContainer, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name="calendarCheck" color={colors.onPrimaryContainer} size={48} />
            </View>
          </View>
          <Text style={[typography.titleMedium, { color: colors.onBackground, textAlign: 'center' }]}>{t('home_empty_title')}</Text>
          <Text style={[typography.bodyMedium, { color: colors.onSurfaceVariant, textAlign: 'center' }]}>{t('home_empty_body')}</Text>
          <Pressable onPress={newReminder} accessibilityRole="button" style={{ flexDirection: 'row', alignItems: 'center', columnGap: 8, height: spacing.primaryButtonHeight, paddingHorizontal: 24, borderRadius: shapes.pill, backgroundColor: colors.primary }}>
            <Icon name="plus" color={colors.onPrimary} size={20} />
            <Text style={[typography.labelLarge, { color: colors.onPrimary }]}>{t('home_empty_cta')}</Text>
          </Pressable>
          {footer}
        </View>
      ) : (
        <SectionList
          sections={(data?.sections ?? []).map((s) => ({ id: s.id, data: s.items }))}
          keyExtractor={(item) => item.key}
          contentContainerStyle={{ paddingHorizontal: spacing.screenPadding }}
          ItemSeparatorComponent={() => <View style={{ height: 8 }} />}
          renderSectionHeader={({ section }) => (
            <Text accessibilityRole="header" style={[typography.titleSmall, { color: section.id === 'overdue' ? colors.error : colors.primary, height: spacing.sectionHeaderHeight, paddingTop: 12, backgroundColor: colors.background }]}>
              {t(section.id === 'finished' ? 'section_finished' : `home_section_${section.id}`)}
            </Text>
          )}
          renderItem={({ item }) => (
            <Animated.View entering={reduce ? undefined : FadeIn.duration(motion.short4)} exiting={reduce ? undefined : FadeOut.duration(motion.short3)} layout={reduce ? undefined : LinearTransition.duration(motion.medium2)}>
              <HomeCard item={item} data={data!} on={{ ...h, open: (id) => router.push(`/editor/${id}`) }} />
            </Animated.View>
          )}
          ListHeaderComponent={data?.pages ? (
            <View style={{ paddingVertical: 8 }}>
              <SummaryPager pages={data.pages} overdue={data.sections.find((s) => s.id === 'overdue')?.items.length ?? 0} onOpen={(ym) => router.push(`/summary/${ym}` as never)} />
            </View>
          ) : undefined}
          ListFooterComponent={data ? footer : undefined}
        />
      )}
      {data && !data.empty && (
        <Pressable onPress={newReminder} accessibilityRole="button" style={{ position: 'absolute', end: spacing.screenPadding, bottom: h.snack ? spacing.screenPadding * 2 + spacing.minTouchTarget : spacing.screenPadding, flexDirection: 'row', alignItems: 'center', columnGap: 12, height: spacing.fabHeight, paddingHorizontal: 20, borderRadius: shapes.large, backgroundColor: colors.primaryContainer }}>
          <Text style={[typography.labelLarge, { color: colors.onPrimaryContainer }]}>{t('home_fab')}</Text>
          <Icon name="plus" color={colors.onPrimaryContainer} size={24} />
        </Pressable>
      )}
      <Snackbar snack={h.snack} onDismiss={h.dismissSnack} />
      {!newSeen && settings.lastSeenVersion !== version && <WhatsNewDialog version={version} onDismiss={dismissNew} />}
      {h.loan && <LoanFinishedDialog loan={h.loan} onLater={h.closeLoan} onEnd={() => { h.closeLoan(); h.finish(h.loan!.id); }} />}
      {h.sheet && data && (
        <SnoozeSheet
          ctx={h.sheet.ctx} title={h.sheet.r.title} defaultMinutes={data.d.settings.read().snoozeMinutes}
          onCancel={h.closeSnooze} onConfirm={(at) => void h.confirmSnooze(at)}
        />
      )}
    </SafeAreaView>
  );
}
