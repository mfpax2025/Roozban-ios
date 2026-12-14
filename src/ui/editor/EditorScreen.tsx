/** Reminder editor (boards 20–33, 60–69, 160–167, 220–227): base and financial fields, frequency, sound, next ring + day-before line, save, delete. */
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { longDate, timeText } from '../../core/format/jalaliText';
import type { WeekDay } from '../../core/jalali/jalali';
import { epochDayOf, jalaliOf } from '../../core/zone';
import { getLanguage, t } from '../../i18n/t';
import { dateNames } from '../../notify/texts';
import { Icon } from '../icons/Icon';
import { AddPhotoSheet } from '../photos/AddPhotoSheet';
import { PhotoViewer } from '../photos/PhotoViewer';
import { PhotosSection } from '../photos/PhotosSection';
import { useEditorPhotos } from '../photos/useEditorPhotos';
import { Snackbar } from '../home/Snackbar';
import { JalaliDatePicker } from '../pickers/JalaliDatePicker';
import { TimePicker24 } from '../pickers/TimePicker24';
import { shapes, spacing, typography, useTheme } from '../theme';
import { DayOfMonthSheet } from './DayOfMonthSheet';
import { dayOfMonthLabel, errorText, nextRingValue, noticeText } from './editorText';
import { BoxField } from './Field';
import { FrequencyTabs, WeekdayChips } from './FrequencyTabs';
import { FinanceSection } from './FinanceSection';
import { NextRingLine, NoticeRow, SoundRow, SwitchRow } from './InfoRows';
import { useEditor } from './useEditor';

/** `id` null = new reminder. */
export function EditorScreen({ id }: { id: number | null }) {
  const { colors } = useTheme();
  const photos = useEditorPhotos(id);
  const e = useEditor(id, photos.attachPending);
  const [picker, setPicker] = useState<'date' | 'time' | 'day' | null>(null);
  const [sheet, setSheet] = useState(false);
  const [viewing, setViewing] = useState<number | null>(null);
  const missing = e?.missing;
  useEffect(() => { if (missing) router.back(); }, [missing]);
  if (!e || e.missing) return <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} />;
  const { draft, errors } = e;
  const fa = getLanguage() === 'fa';
  const err = (...which: typeof errors) => { const hit = errors.find((x) => which.includes(x)); return hit && errorText(hit); };
  const input = (style: object) => [typography.bodyLarge, { color: colors.onSurface, padding: 0 }, style];
  const value = (text: string) => <Text style={[typography.bodyLarge, { color: colors.onSurface }]}>{text}</Text>;
  const icon = (name: 'close' | 'trash', label: string, onPress: () => void) => (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} style={{ width: spacing.minTouchTarget, height: spacing.minTouchTarget, alignItems: 'center', justifyContent: 'center' }}>
      <Icon name={name} size={24} color={colors.onSurfaceVariant} />
    </Pressable>
  );
  const confirmDelete = () => Alert.alert(t('editor_delete_dialog_title'), t('editor_delete_dialog_message'), [
    { text: t('time_picker_cancel'), style: 'cancel' },
    { text: t('editor_delete_dialog_confirm'), style: 'destructive', onPress: () => void e.remove().then(() => router.back()) },
  ]);
  const toggleFin = (on: boolean) => (on || !e.offNeedsConfirm ? e.setFin({ on }) : Alert.alert(t('fin_off_title'), t('fin_off_text'), [
    { text: t('time_picker_cancel'), style: 'cancel' },
    { text: t('time_picker_confirm'), style: 'destructive', onPress: () => e.setFin({ on: false }) },
  ]));
  const dateField = (label: string) => (
    <BoxField label={label} icon="calendar" onPress={() => setPicker('date')} a11y={t('editor_open_calendar_cd')} error={err('ONCE_IN_PAST')}>
      {value(longDate(jalaliOf(draft.date), dateNames(), fa))}
    </BoxField>
  );
  const toggleDay = (d: WeekDay) => e.set({ days: new Set(draft.days.has(d) ? [...draft.days].filter((x) => x !== d) : [...draft.days, d]) });
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 4 }}>
        {icon('close', t('editor_close_cd'), () => router.back())}
        <Text accessibilityRole="header" style={[typography.headlineSmall, { flex: 1, color: colors.onBackground }]}>{t(e.isNew ? 'editor_title_new' : 'editor_title_edit')}</Text>
        {!e.isNew && icon('trash', t('editor_delete_cd'), confirmDelete)}
      </View>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 20, padding: spacing.screenPadding }}>
        <BoxField label={t('editor_field_title_label')} error={err('TITLE_REQUIRED', 'TITLE_TOO_LONG')}>
          <TextInput value={draft.title} onChangeText={(title) => e.set({ title })} placeholder={t('editor_field_title_placeholder')} placeholderTextColor={colors.onSurfaceVariant} style={input({})} />
        </BoxField>
        <BoxField label={draft.description ? t('editor_field_description_label') : undefined} minHeight={88} error={err('DESCRIPTION_TOO_LONG')}>
          <TextInput multiline value={draft.description} onChangeText={(description) => e.set({ description })} placeholder={t('editor_field_description_placeholder')} placeholderTextColor={colors.onSurfaceVariant} style={input({ minHeight: 72, textAlignVertical: 'top' })} />
        </BoxField>
        <PhotosSection photos={photos.photos} onAdd={() => setSheet(true)} onRemove={(i) => void photos.remove(i)} onOpen={setViewing} />
        <SwitchRow icon="wallet" title={t('fin_switch_label')} sub={t('fin_switch_sub')} on={draft.fin.on} onChange={toggleFin} />
        {draft.fin.on && <FinanceSection fin={draft.fin} setFin={e.setFin} err={err} next={e.nextInstallment} />}
        <View style={{ gap: 8 }}>
          <Text style={[typography.labelLarge, { color: colors.onSurface }]}>{t('editor_frequency_legend')}</Text>
          <FrequencyTabs value={draft.frequency} onChange={(frequency) => e.set({ frequency })} />
        </View>
        {draft.frequency === 'ONCE' && dateField(t(draft.fin.on ? 'fin_due_date_label' : 'editor_field_date_label'))}
        {draft.frequency === 'WEEKLY' && <WeekdayChips days={draft.days} onToggle={toggleDay} />}
        {err('WEEKLY_NO_DAY') !== undefined && <Text accessibilityLiveRegion="polite" style={[typography.labelMedium, { color: colors.error }]}>{err('WEEKLY_NO_DAY')}</Text>}
        {draft.frequency === 'MONTHLY' && (
          <BoxField label={t('editor_field_day_label')} icon="chevronDown" onPress={() => setPicker('day')} a11y={t('editor_pick_day_cd')} error={err('DAY_INVALID')} note={draft.dayOfMonth === 31 ? t('editor_day_last_note') : undefined}>
            {value(dayOfMonthLabel(draft.dayOfMonth))}
          </BoxField>
        )}
        <BoxField label={t('editor_field_time_label')} icon="clock" onPress={() => setPicker('time')} a11y={t('editor_pick_time_cd')}>
          {value(timeText(draft.time.hour, draft.time.minute, fa))}
        </BoxField>
        {draft.frequency === 'DAILY' && dateField(t('editor_field_start_date_label'))}
        <SoundRow on={draft.sound} onChange={(sound) => e.set({ sound })} />
        <NextRingLine value={nextRingValue(e.nextRingAt, e.zone)}>
          {draft.fin.on && <NoticeRow text={noticeText(e.notice, e.zone)} on={draft.fin.preNotice} enabled={'at' in e.notice} onChange={(preNotice) => e.setFin({ preNotice })} />}
        </NextRingLine>
      </ScrollView>
      <Pressable onPress={() => void e.save().then((ok) => ok && router.back())} accessibilityRole="button"
        style={{ margin: spacing.screenPadding, height: spacing.primaryButtonHeight, borderRadius: shapes.pill, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primary }}>
        <Text style={[typography.labelLarge, { color: colors.onPrimary }]}>{t('editor_save')}</Text>
      </Pressable>
      {viewing !== null && <PhotoViewer photos={photos.photos} initial={viewing} owner="REMINDER" title={draft.title} onDelete={(i) => void photos.remove(i)} onClose={() => setViewing(null)} />}
      {sheet && (
        <AddPhotoSheet count={photos.count} storage={photos.storage} onClose={() => setSheet(false)} onChangeStorage={photos.toggleStorage}
          onRequest={(kind) => { setSheet(false); void photos.launch(kind); }} />
      )}
      <Snackbar snack={photos.savedInside ? { message: t('photo_saved_internal') } : null} onDismiss={photos.clearSavedInside} />
      {picker === 'date' && (
        <JalaliDatePicker value={jalaliOf(draft.date)} today={jalaliOf(e.today)} min={jalaliOf(e.today)} onCancel={() => setPicker(null)}
          onConfirm={(j) => { e.set({ date: epochDayOf(j) }); setPicker(null); }} />
      )}
      {picker === 'time' && <TimePicker24 hour={draft.time.hour} minute={draft.time.minute} onCancel={() => setPicker(null)} onConfirm={(hour, minute) => { e.set({ time: { hour, minute } }); setPicker(null); }} />}
      {picker === 'day' && <DayOfMonthSheet value={draft.dayOfMonth} onCancel={() => setPicker(null)} onConfirm={(dayOfMonth) => { e.set({ dayOfMonth }); setPicker(null); }} />}
    </SafeAreaView>
  );
}
