/** Notification categories (TECHNICAL-iOS §7.4); every action opens the app. */
import * as Notifications from 'expo-notifications';
import type { Settings } from '../domain/model/settings';
import { t } from '../i18n/t';

let registered = '';
const action = (identifier: string, buttonTitle: string) => ({ identifier, buttonTitle, options: { opensAppToForeground: true } });

/** Registers `alarm`, `alarm_fin`, `alarm_fin_received` again only when language or default snooze changed. */
export async function registerCategories(s: Pick<Settings, 'language' | 'snoozeMinutes'>): Promise<void> {
  const key = `${s.language}:${s.snoozeMinutes}`;
  if (key === registered) return;
  const snooze = [
    action('SNOOZE_DEFAULT', t('notify_snooze_default', t(`snooze_preset_${s.snoozeMinutes}`))),
    action('SNOOZE_MORE', t('notification_action_snooze')),
  ];
  await Promise.all([
    Notifications.setNotificationCategoryAsync('alarm', snooze),
    Notifications.setNotificationCategoryAsync('alarm_fin', [action('PAID', t('fin_paid')), ...snooze]),
    Notifications.setNotificationCategoryAsync('alarm_fin_received', [action('PAID', t('collected')), ...snooze]),
  ]);
  registered = key;
}
