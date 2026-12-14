/** The only place that schedules notifications (TECHNICAL-iOS §7.3): plan → diff by identifier. */
import * as Notifications from 'expo-notifications';
import type { NotifySync, UseCaseDeps } from '../domain/usecase/ports';
import { registerCategories } from './categories';
import { type PlannedNotification, planNotifications } from './plan';

const request = (p: PlannedNotification): Notifications.NotificationRequestInput => ({
  identifier: p.identifier,
  content: {
    title: p.title, body: p.body, sound: p.sound ? 'default' : false, data: { kind: p.kind, reminderId: p.reminderId, at: p.time },
    ...(p.category ? { categoryIdentifier: p.category } : {}),
  },
  trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: p.time },
});

/** Cancels first (stale or changed text), then schedules what is missing: never more than 60 pending. */
async function run(d: Omit<UseCaseDeps, 'notify'>): Promise<void> {
  const s = d.settings.read();
  await registerCategories(s);
  const [reminders, payments] = await Promise.all([d.repos.reminders.all(), d.repos.payments.all()]);
  const wanted = new Map(planNotifications(reminders, payments, s, d.clock.now(), d.clock.zone).map((p) => [p.identifier, p]));
  for (const req of await Notifications.getAllScheduledNotificationsAsync()) {
    const p = wanted.get(req.identifier);
    if (p && req.content.title === p.title && req.content.body === p.body) wanted.delete(req.identifier);
    else await Notifications.cancelScheduledNotificationAsync(req.identifier);
  }
  for (const p of wanted.values()) await Notifications.scheduleNotificationAsync(request(p));
}

/** `sync()` runs one after another; errors are logged, never thrown. */
export function createScheduler(d: Omit<UseCaseDeps, 'notify'>): NotifySync {
  let last: Promise<void> = Promise.resolve();
  return {
    sync: () => (last = last.then(() => run(d)).catch((e: unknown) => console.warn('notify sync failed', e))),
  };
}
