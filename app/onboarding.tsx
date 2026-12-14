/** Onboarding (first run) and permission re-check — boards 248–251, TECHNICAL-iOS §10. */
import Constants from 'expo-constants';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Modal, Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { localize } from '../src/core/format/digits';
import { readSettings, writeSetting } from '../src/data/settings';
import { advance, allGranted, back, computeSteps, marksDone, start, type Flow, type Mode, type Move, type Step } from '../src/domain/onboarding/steps';
import { getLanguage, t } from '../src/i18n/t';
import { openSettings, readStatus, request, type Status } from '../src/notify/permissions';
import { EnterView, Fill } from '../src/ui/components/Motion';
import { shapes, spacing, typography, useTheme } from '../src/ui/theme';

const TEXTS: Record<Step, [title: string, reason: string]> = {
  NOTIFICATIONS: ['settings_permission_notifications', 'onboarding_notifications_reason'],
  PHOTOS_SAVE: ['settings_photo_gallery', 'photo_gallery_rationale'],
};

export default function Onboarding() {
  const mode: Mode = useLocalSearchParams<{ mode?: string }>().mode === 'recheck' ? 'recheck' : 'first';
  const { colors } = useTheme();
  const [flow, setFlow] = useState<Flow | null>(null);
  const [status, setStatus] = useState<Status | null>(null);
  const [dialog, setDialog] = useState(false);
  const inSettings = useRef(false);

  const leave = useCallback(() => (mode === 'first' ? router.replace('/') : router.back()), [mode]);
  const go = useCallback((f: Flow, m: Move) => {
    if (marksDone(mode, m)) {
      if (!readSettings().onboardingDone) writeSetting('lastSeenVersion', Constants.expoConfig?.version ?? '1.0.0'); // fresh install: no «تازه‌ها»
      writeSetting('onboardingDone', true);
    }
    if (m.kind === 'step') setFlow({ ...f, index: m.index });
    else leave();
  }, [mode, leave]);

  useEffect(() => {
    void readStatus().then((s) => {
      const steps = computeSteps(readSettings().photoStorage, s);
      setStatus(s);
      if (!allGranted(steps)) setFlow(start(steps));
      else if (mode === 'recheck') setDialog(true);
      else go(start(steps), { kind: 'finish' });
    });
  }, [mode, go]);

  const step = flow?.steps[flow.index];
  const blocked = step === 'NOTIFICATIONS' && status?.notificationsBlocked === true;
  const next = useCallback(async () => {
    if (!flow) return;
    const s = await readStatus();
    setStatus(s);
    go(flow, advance(flow, s));
  }, [flow, go]);

  // Returning from the system settings moves on, granted or not (OI03).
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active' && inSettings.current) { inSettings.current = false; void next(); }
    });
    return () => sub.remove();
  }, [next]);

  const allow = async () => {
    if (!step) return;
    if (blocked) { inSettings.current = true; await openSettings(); return; }
    await request(step);
    await next();
  };

  const persian = getLanguage() === 'fa';
  const [title, reason] = step ? TEXTS[step] : ['', ''];
  const btn = { height: spacing.primaryButtonHeight, borderRadius: shapes.pill, alignItems: 'center', justifyContent: 'center' } as const;
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background, paddingHorizontal: spacing.screenPadding }}>
      {flow && step && (
        <>
          <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: spacing.minTouchTarget }}>
            {(flow.index > 0 || mode === 'recheck') && (
              <Pressable accessibilityRole="button" accessibilityLabel={t('settings_back_cd')} onPress={() => go(flow, back(flow))}
                style={{ width: spacing.minTouchTarget, height: spacing.minTouchTarget, justifyContent: 'center' }}>
                <Text style={[typography.titleLarge, { color: colors.onBackground }]}>{persian ? '→' : '←'}</Text>
              </Pressable>
            )}
            <Text style={[typography.labelLarge, { color: colors.onSurfaceVariant, marginStart: 'auto' }]}>
              {t('onboarding_step_counter', localize(String(flow.index + 1), persian), localize(String(flow.steps.length), persian))}
            </Text>
          </View>
          <View accessibilityRole="progressbar" accessibilityLabel={t('onboarding_progress')} style={{ flexDirection: 'row', gap: 8 }}>
            {flow.steps.map((s, i) => (
              <View key={s} style={{ flex: 1, height: 4, borderRadius: 2, backgroundColor: colors.surfaceContainerHighest, overflow: 'hidden' }}><Fill on={i <= flow.index} color={colors.primary} /></View>
            ))}
          </View>
          <EnterView key={step} slide={persian ? -32 : 32}>
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
            <View style={{ width: 120, height: 120, borderRadius: 60, backgroundColor: colors.primaryContainer, alignItems: 'center', justifyContent: 'center' }}>
              <Svg width={56} height={56} viewBox="0 0 24 24" fill="none" stroke={colors.onPrimaryContainer} strokeWidth={1.5} strokeLinecap="round">
                <Path d="M10.27 21a2 2 0 0 0 3.46 0M3.26 15.33A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.67C19.41 13.96 18 12.5 18 8A6 6 0 0 0 6 8c0 4.5-1.41 5.96-2.74 7.33" />
              </Svg>
            </View>
            <Text style={[typography.headlineMedium, { color: colors.onBackground, marginTop: 32, textAlign: 'center' }]}>{t(title)}</Text>
            <Text style={[typography.bodyLarge, { color: colors.onSurfaceVariant, marginTop: 12, textAlign: 'center' }]}>{t(reason)}</Text>
          </View>
          </EnterView>
          <Pressable accessibilityRole="button" onPress={() => void allow()} style={[btn, { backgroundColor: colors.primary }]}>
            <Text style={[typography.labelLarge, { color: colors.onPrimary }]}>{t(blocked ? 'onboarding_open_settings' : 'onboarding_allow')}</Text>
          </Pressable>
          <Pressable accessibilityRole="button" onPress={() => void next()} style={[btn, { marginBottom: 8 }]}>
            <Text style={[typography.labelLarge, { color: colors.primary }]}>{t('onboarding_later')}</Text>
          </Pressable>
        </>
      )}
      <Modal transparent visible={dialog} animationType="none" onRequestClose={leave}>
        <View style={{ flex: 1, backgroundColor: `rgba(0,0,0,${colors.scrimAlpha})`, justifyContent: 'center', padding: 24 }}>
          <View style={{ backgroundColor: colors.surfaceContainerHigh, borderRadius: shapes.extraLarge, padding: 24 }}>
            <Text style={[typography.headlineSmall, { color: colors.onSurface, textAlign: 'center' }]}>{t('settings_recheck_dialog_title')}</Text>
            <Text style={[typography.bodyMedium, { color: colors.onSurfaceVariant, marginTop: 16 }]}>{t('settings_recheck_dialog_body')}</Text>
            <Pressable accessibilityRole="button" onPress={leave} style={{ alignSelf: 'flex-start', minHeight: spacing.minTouchTarget, justifyContent: 'center', marginTop: 16 }}>
              <Text style={[typography.labelLarge, { color: colors.primary }]}>{t('settings_recheck_dialog_confirm')}</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}
