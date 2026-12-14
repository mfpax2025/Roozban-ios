/** Settings (Android boards 240–243 without sound picker, vibration and overlay rows; TECHNICAL-iOS §12). */
import { router } from 'expo-router';
import Constants from 'expo-constants';
import { useState } from 'react';
import { Alert, Pressable, ScrollView, Switch, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { versionText } from '../src/core/format/digits';
import { SNOOZE_MINUTES, type SnoozeMinutes } from '../src/domain/model/settings';
import { getLanguage, t } from '../src/i18n/t';
import { openSettings } from '../src/notify/permissions';
import { Icon } from '../src/ui/icons/Icon';
import { ChoiceDialog, type Choice } from '../src/ui/settings/ChoiceDialog';
import { Row, Section } from '../src/ui/settings/Row';
import { useSettings } from '../src/ui/settings/useSettings';
import { shapes, spacing, typography, useTheme } from '../src/ui/theme';

type Dialog = 'theme' | 'language' | 'snooze' | 'storage' | null;

export default function Settings() {
  const { colors, mode, setMode } = useTheme();
  const [dialog, setDialog] = useState<Dialog>(null);
  const h = useSettings(setMode, (go) => Alert.alert(t('settings_language_reload'), undefined, [{ text: t('settings_recheck_dialog_confirm'), onPress: go }]));
  const { s, access } = h;
  const fa = getLanguage() === 'fa';
  const themes: Choice<typeof s.themeMode>[] = (['SYSTEM', 'LIGHT', 'DARK'] as const).map((v) => ({ value: v, label: t(`settings_theme_${v.toLowerCase()}`) }));
  const langs: Choice<typeof s.language>[] = [{ value: 'fa', label: t('settings_language_fa') }, { value: 'en', label: t('settings_language_en') }];
  const snoozes: Choice<SnoozeMinutes>[] = SNOOZE_MINUTES.map((m) => ({ value: m, label: t(`snooze_preset_${m}`) }));
  const stores: Choice<typeof s.photoStorage>[] = [{ value: 'INTERNAL', label: t('settings_photo_internal') }, { value: 'GALLERY', label: t('settings_photo_gallery') }];
  const status = (on: boolean | undefined) => (on ? `✓ ${t('settings_permission_granted')}` : t('settings_permission_denied'));
  const setLink = (
    <Pressable onPress={() => void openSettings()} accessibilityRole="button" style={{ minHeight: spacing.minTouchTarget, justifyContent: 'center' }}>
      <Text style={[typography.labelLarge, { color: colors.primary }]}>{t('permission_banner_action')}</Text>
    </Pressable>
  );
  const sw = (value: boolean, onChange: (v: boolean) => void, label: string) => (
    <Switch value={value} onValueChange={onChange} accessibilityLabel={label} trackColor={{ true: colors.primary, false: colors.surfaceVariant }} thumbColor={colors.onPrimary} />
  );
  const pick = <T extends string | number>(opts: readonly Choice<T>[], value: T, apply: (v: T) => void, title: string, note?: string) => (
    <ChoiceDialog title={title} options={opts} value={value} note={note} onClose={() => setDialog(null)} onPick={(v) => { setDialog(null); apply(v); }} />
  );
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', columnGap: 4, paddingHorizontal: 4, paddingVertical: 12 }}>
        <Pressable onPress={() => router.back()} accessibilityRole="button" accessibilityLabel={t('settings_back_cd')} style={{ width: spacing.minTouchTarget, height: spacing.minTouchTarget, alignItems: 'center', justifyContent: 'center' }}>
          <View style={{ transform: [{ scaleX: fa ? -1 : 1 }] }}><Icon name="arrowBack" size={24} color={colors.onSurface} /></View>
        </Pressable>
        <Text accessibilityRole="header" style={[typography.headlineSmall, { color: colors.onBackground }]}>{t('settings_title')}</Text>
      </View>
      <ScrollView contentContainerStyle={{ paddingBottom: spacing.listBottomPadding }}>
        <Section title={t('settings_section_appearance')}>
          <Row icon="moon" title={t('settings_theme_label')} sub={t(`settings_theme_${mode.toLowerCase()}`)} onPress={() => setDialog('theme')} chevron />
          <Row icon="globe" title={t('settings_language_label')} sub={t(`settings_language_${s.language}`)} onPress={() => setDialog('language')} chevron />
        </Section>
        <Section title={t('settings_section_sound')}>
          <Row icon="snoozed" title={t('settings_snooze_label')} sub={t(`snooze_preset_${s.snoozeMinutes}`)} onPress={() => setDialog('snooze')} chevron />
          <Row icon="bell" title={t('settings_confirm_sound')} sub={t('settings_confirm_sound_sub')} trailing={sw(s.confirmSound, (v) => h.set('confirmSound', v), t('settings_confirm_sound'))} />
        </Section>
        <Section title={t('settings_section_finance')}>
          <Row icon="calendar" title={t('settings_pre_notice')} sub={t('settings_pre_notice_sub')} trailing={sw(s.preNoticeEnabled, (v) => h.set('preNoticeEnabled', v), t('settings_pre_notice'))} />
        </Section>
        <Section title={t('photos_section_title')}>
          <Row icon="folder" title={t('settings_photo_storage')} sub={t(s.photoStorage === 'GALLERY' ? 'settings_photo_gallery' : 'settings_photo_internal')} onPress={() => setDialog('storage')} chevron />
        </Section>
        <Section title={t('settings_section_permissions')}>
          <Row icon="bell" title={t('settings_permission_notifications')} sub={status(access?.notifications)} trailing={setLink} />
          <Row icon="camera" title={t('add_photo_camera')} sub={status(access?.camera)} trailing={setLink} />
          <Row icon="image" title={t('settings_photo_gallery')} sub={status(access?.photosSave)} trailing={setLink} />
          <Pressable onPress={() => router.push('/onboarding?mode=recheck')} accessibilityRole="button"
            style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'center', columnGap: 8, height: spacing.primaryButtonHeight, margin: spacing.screenPadding, borderRadius: shapes.pill, backgroundColor: colors.secondaryContainer }}>
            <Text style={[typography.labelLarge, { color: colors.onSecondaryContainer }]}>{t('settings_recheck_button')}</Text>
            <Icon name="refresh" size={20} color={colors.onSecondaryContainer} />
          </Pressable>
        </Section>
        <Section title={t('settings_section_about')}>
          <Row icon="info" title={t('app_name')} sub={t('settings_version_label', versionText(Constants.expoConfig?.version ?? '1.0.0', fa))} />
        </Section>
      </ScrollView>
      {dialog === 'theme' && pick(themes, mode, h.setTheme, t('settings_theme_label'))}
      {dialog === 'language' && pick(langs, s.language, h.setLanguageTo, t('settings_language_label'), t('settings_language_reload'))}
      {dialog === 'snooze' && pick(snoozes, s.snoozeMinutes, (v) => h.set('snoozeMinutes', v), t('settings_snooze_label'))}
      {dialog === 'storage' && pick(stores, s.photoStorage, (v) => h.set('photoStorage', v), t('settings_photo_storage'), t('settings_photo_note'))}
    </SafeAreaView>
  );
}
