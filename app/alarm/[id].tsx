/** In-app alarm screen (TECHNICAL-iOS §8; Android boards 40/41, 70/71 V3, 230/231 Y5). */
import { router, Stack, useLocalSearchParams, type Href } from 'expo-router';
import { useEffect, useState, type ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { group } from '../../src/core/format/amountText';
import { isRowPayable } from '../../src/domain/finance/payability';
import type { Reminder } from '../../src/domain/model/reminder';
import { completeInstallments, payLatestDue } from '../../src/domain/usecase/ledger';
import type { UseCaseDeps } from '../../src/domain/usecase/ports';
import { dismiss, snooze } from '../../src/domain/usecase/reminders';
import { getLanguage, t } from '../../src/i18n/t';
import { confirmFeedback } from '../../src/feedback/confirm';
import { appDeps } from '../../src/notify/runtime';
import { when } from '../../src/notify/texts';
import { useAlarmLoop } from '../../src/ui/alarm/useAlarmLoop';
import { LoanFinishedDialog } from '../../src/ui/components/LoanFinishedDialog';
import { Pulse } from '../../src/ui/components/Motion';
import { LongPressButton } from '../../src/ui/components/LongPressButton';
import { SnoozeSheet } from '../../src/ui/snooze/SnoozeSheet';
import { contextFor } from '../../src/ui/snooze/snoozeRows';
import { shapes, spacing, typography, useTheme } from '../../src/ui/theme';

type Loaded = { d: UseCaseDeps; r: Reminder; payable: boolean };
const leave = (to: Href) => (router.canGoBack() ? router.dismissTo(to) : router.replace(to));

function Chip({ label, outlined = false }: { label: string; outlined?: boolean }) {
  const { colors } = useTheme();
  const box = outlined ? { borderWidth: 1, borderColor: colors.outline } : { backgroundColor: colors.secondaryContainer };
  return (
    <View style={[box, { borderRadius: shapes.extraSmall, paddingHorizontal: 12, paddingVertical: 6 }]}>
      <Text style={[typography.labelMedium, { color: outlined ? colors.onSurface : colors.onSecondaryContainer }]}>{label}</Text>
    </View>
  );
}

function Tonal({ label, onPress }: { label: string; onPress: () => void }) {
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={{
        height: spacing.primaryButtonHeight, borderRadius: shapes.pill, alignItems: 'center', justifyContent: 'center',
        backgroundColor: colors.secondaryContainer,
      }}
    >
      <Text style={[typography.labelLarge, { color: colors.onSecondaryContainer }]}>{label}</Text>
    </Pressable>
  );
}

function Rings() {
  const { colors } = useTheme();
  const bell = (
    <Svg width={40} height={40} viewBox="0 0 24 24" fill="none" stroke={colors.onPrimary} strokeWidth={1.5} strokeLinecap="round">
      <Path d="M10.27 21a2 2 0 0 0 3.46 0M3.26 15.33A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.67C19.41 13.96 18 12.5 18 8A6 6 0 0 0 6 8c0 4.5-1.41 5.96-2.74 7.33" />
    </Svg>
  );
  const ring = (size: number, backgroundColor: string, inner?: ReactNode) => (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor, alignItems: 'center', justifyContent: 'center' }}>
      {inner}
    </View>
  );
  return ring(208, colors.surfaceContainer, ring(152, colors.primaryContainer, ring(96, colors.primary, <Pulse>{bell}</Pulse>)));
}

export default function AlarmScreen() {
  const { id, snooze: openSheet } = useLocalSearchParams<{ id: string; snooze?: string }>();
  const { colors } = useTheme();
  const [l, setL] = useState<Loaded | null>(null);
  const [, tick] = useState(0);
  const [loan, setLoan] = useState(false); // finished-loan dialog (FD06)
  const [sheet, setSheet] = useState(openSheet === '1'); // SNOOZE_MORE opens it at once
  const stop = useAlarmLoop(l ? l.r.soundEnabled : null);
  useEffect(() => {
    void (async () => {
      const d = await appDeps();
      const r = await d.repos.reminders.get(Number(id));
      if (!r) return leave('/');
      const rows = await d.repos.payments.forReminder(r.id);
      setL({ d, r, payable: r.finance !== null && rows.some((p) => isRowPayable(p, d.clock.now(), d.clock.zone)) });
    })();
    const i = setInterval(() => tick((n) => n + 1), 10_000);
    return () => clearInterval(i);
  }, [id]);
  if (!l) return <View style={{ flex: 1, backgroundColor: colors.background }} />;

  const { d, r } = l;
  const f = r.finance;
  const act = (work: () => Promise<unknown>, to: Href) => async () => {
    stop();
    await work().catch((e: unknown) => console.warn('alarm action failed', e));
    leave(to);
  };
  /** Loop stopped → chime + haptic → dialog on the last installment (FD06) → close. */
  const onPay = async () => {
    stop();
    const paid = await payLatestDue(d, r.id).catch((e: unknown) => void console.warn('alarm pay failed', e));
    if (!paid) return leave('/');
    await confirmFeedback(d);
    if (paid.finishedLoan) setLoan(true);
    else leave('/');
  };
  const closeLoan = (end: boolean) => async () => {
    setLoan(false);
    if (end) await completeInstallments(d, r.id).catch((e: unknown) => console.warn('complete failed', e));
    leave('/');
  };
  const onDismiss = act(() => dismiss(d), '/');
  const [date, time] = when(d.clock.now(), d.clock.zone);
  const received = f?.category === 'CHECK' && f.checkDirection === 'RECEIVED';
  const muted = { color: colors.onSurfaceVariant, textAlign: 'center' } as const;
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background, padding: spacing.screenPadding * 1.5 }}>
      <Stack.Screen options={{ presentation: 'fullScreenModal', gestureEnabled: false }} />
      <View style={{ flex: 1, alignItems: 'center', gap: 12 }}>
        <Text style={[typography.titleSmall, muted, { marginTop: 24 }]}>{t(f ? 'alarm_fin_header' : 'alarm_header')}</Text>
        <Text accessibilityLabel={t('alarm_time_cd', time)} style={[typography.displayLarge, { color: colors.onBackground }]}>
          {time}
        </Text>
        <Text style={[typography.bodyLarge, muted]}>{date}</Text>
        <View style={{ marginVertical: 16 }}>
          <Rings />
        </View>
        <Text style={[typography.headlineMedium, { color: colors.onBackground, textAlign: 'center' }]}>{r.title}</Text>
        {f && (
          <Text style={[typography.headlineSmall, { color: colors.primary }]}>
            {group(f.amount, getLanguage() === 'fa')} <Text style={typography.bodyMedium}>{t('fin_amount_unit')}</Text>
          </Text>
        )}
        {r.description !== '' && <Text style={[typography.bodyLarge, muted]}>{r.description}</Text>}
        <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
          {f && <Chip label={t(`fin_category_${f.category.toLowerCase()}`)} />}
          <Chip label={t(`frequency_${r.recurrence.kind.toLowerCase()}`)} />
          {!r.soundEnabled && <Chip label={t('alarm_silent_chip')} outlined />}
        </View>
      </View>
      {sheet && (
        <SnoozeSheet
          ctx={contextFor(d, r)} title={r.title} defaultMinutes={d.settings.read().snoozeMinutes}
          onCancel={() => setSheet(false)} onConfirm={(at) => void act(() => snooze(d, r.id, at), '/')()}
        />
      )}
      {loan && <LoanFinishedDialog loan={{ id: r.id, title: r.title, total: f?.installmentTotal ?? 0 }} onEnd={() => void closeLoan(true)()} onLater={() => void closeLoan(false)()} />}
      {f ? (
        <View style={{ gap: 12 }}>
          {l.payable && (
            <Pressable
              onPress={() => void onPay()}
              accessibilityRole="button"
              style={{
                height: spacing.primaryButtonHeight, borderRadius: shapes.pill, backgroundColor: colors.primary,
                alignItems: 'center', justifyContent: 'center',
              }}
            >
              <Text style={[typography.labelLarge, { color: colors.onPrimary }]}>{t(received ? 'collected' : 'fin_paid')}</Text>
            </Pressable>
          )}
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <View style={{ flex: 1 }}>
              <Tonal label={t('alarm_snooze')} onPress={() => setSheet(true)} />
            </View>
            <View style={{ flex: 1 }}>
              <LongPressButton label={t('long_press_action')} onConfirm={onDismiss} outlined tapHint={false} />
            </View>
          </View>
          <Text style={[typography.bodySmall, muted]}>{t('alarm_fin_hold_hint')}</Text>
        </View>
      ) : (
        <View style={{ gap: 12 }}>
          <Tonal label={t('alarm_snooze')} onPress={() => setSheet(true)} />
          <LongPressButton label={t('long_press_action')} onConfirm={onDismiss} />
        </View>
      )}
    </SafeAreaView>
  );
}
