import { Redirect, router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { readSettings } from '../src/data/settings';
import { t } from '../src/i18n/t';
import { addDebugReminder } from '../src/notify/debug';
import { shapes, spacing, typography, useTheme } from '../src/ui/theme';

/** Home — temporary placeholder (theme, fonts, RTL check) until the real Home phase. */
export default function Home() {
  const { colors, mode, setMode } = useTheme();
  if (!readSettings().onboardingDone) return <Redirect href="/onboarding" />;
  const next = mode === 'SYSTEM' ? 'LIGHT' : mode === 'LIGHT' ? 'DARK' : 'SYSTEM';
  return (
    <View style={{ flex: 1, backgroundColor: colors.background, padding: spacing.screenPadding, justifyContent: 'center' }}>
      <Text style={[typography.titleLarge, { color: colors.onBackground }]}>{t('app_name')}</Text>
      <Text style={[typography.bodyLarge, { color: colors.onSurfaceVariant, marginTop: 8 }]}>{t('long_press_hint')}</Text>
      <Pressable
        onPress={() => setMode(next)}
        style={{
          marginTop: 24, height: spacing.primaryButtonHeight, borderRadius: shapes.pill,
          backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24,
        }}
      >
        <Text style={[typography.labelLarge, { color: colors.onPrimary }]}>{mode}</Text>
      </Pressable>
      <Pressable onPress={() => router.push('/onboarding?mode=recheck')} style={{ marginTop: 12, minHeight: spacing.minTouchTarget, justifyContent: 'center' }}>
        <Text style={[typography.labelLarge, { color: colors.primary }]}>{t('settings_recheck_button')}</Text>
      </Pressable>
      {__DEV__ && (
        <Pressable
          onPress={() => void addDebugReminder()}
          style={{
            marginTop: 12, height: spacing.primaryButtonHeight, borderRadius: shapes.pill, borderWidth: 1,
            borderColor: colors.outline, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24,
          }}
        >
          <Text style={[typography.labelLarge, { color: colors.primary }]}>{t('debug_test_reminder')}</Text>
        </Pressable>
      )}
    </View>
  );
}
