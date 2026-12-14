/** __DEV__ only (removed in iOS-29): a Once reminder 1–2 minutes ahead, saved through the use case. */
import * as Notifications from 'expo-notifications';
import { toLocal } from '../core/zone';
import { saveReminder } from '../domain/usecase/reminders';
import { t } from '../i18n/t';
import { appDeps } from './runtime';

export async function addDebugReminder(): Promise<void> {
  try {
    await Notifications.requestPermissionsAsync();
    const d = await appDeps();
    const l = toLocal(d.clock.now() + 120_000, d.clock.zone);
    await saveReminder(d, {
      id: 0, title: t('debug_test_reminder'), description: '', time: { hour: l.hour, minute: l.minute },
      recurrence: { kind: 'ONCE', date: l.epochDay }, enabled: true, nextTriggerAt: null, snoozedUntil: null,
      soundEnabled: true, preNoticeEnabled: false, finance: null, preNoticeSentFor: null, completedAt: null,
      createdAt: 0, updatedAt: 0,
    });
  } catch (e) {
    console.warn('debug reminder failed', e);
  }
}
