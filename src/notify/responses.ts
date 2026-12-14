/** Notification responses (TECHNICAL-iOS §7.5): catch-up first, then the response table. */
import * as Notifications from 'expo-notifications';
import { router, type Href } from 'expo-router';
import { useEffect } from 'react';
import { confirmFeedback } from '../feedback/confirm';
import { payLatestDue } from '../domain/usecase/ledger';
import type { UseCaseDeps } from '../domain/usecase/ports';
import { snooze } from '../domain/usecase/reminders';
import { activate, appDeps } from './runtime';

type Data = { kind?: string; reminderId?: number | null };
const HOME: Href = '/';
const ringing = (data: Data) => (data.kind === 'due' || data.kind === 'snooze') && typeof data.reminderId === 'number';
const alarm = (id: number): Href => ({ pathname: '/alarm/[id]', params: { id: String(id) } });

/** Where a response leads; the use case runs here (snooze, paid). Catch-up has already run. */
export async function routeResponse(d: UseCaseDeps, action: string, data: Data): Promise<Href> {
  const id = data.reminderId;
  if (typeof id !== 'number') return HOME;
  if (action === 'SNOOZE_DEFAULT') {
    const target = d.clock.now() + d.settings.read().snoozeMinutes * 60_000;
    return (await snooze(d, id, target)) ? { pathname: '/', params: { snoozedUntil: String(target) } } : HOME;
  }
  if (action === 'SNOOZE_MORE') return { pathname: '/alarm/[id]', params: { id: String(id), snooze: '1' } };
  if (action === 'PAID') {
    if (await payLatestDue(d, id)) void confirmFeedback(d); // FD05: no dialog; the finished card waits on Home
    return HOME;
  }
  return action === Notifications.DEFAULT_ACTION_IDENTIFIER && ringing(data) ? alarm(id) : HOME;
}

let handled = '';

/** Listener and cold start can report the same response: it is handled once. */
export async function handleResponse(r: Notifications.NotificationResponse): Promise<void> {
  const key = `${r.notification.request.identifier}:${r.actionIdentifier}`;
  if (key === handled) return;
  handled = key;
  await activate();
  router.push(await routeResponse(await appDeps(), r.actionIdentifier, r.notification.request.content.data as Data));
  await Notifications.clearLastNotificationResponseAsync();
}

/** Foreground: a ringing notification opens the alarm screen instead of a banner; notices show. */
Notifications.setNotificationHandler({
  handleNotification: async (n) => {
    const data = n.request.content.data as Data;
    const ring = ringing(data);
    if (ring) void activate().then(() => router.push(alarm(data.reminderId!)));
    return { shouldShowBanner: !ring, shouldShowList: !ring, shouldPlaySound: !ring, shouldSetBadge: false };
  },
});

/** Mounted once the navigator renders (`ready`). */
export function useNotificationResponses(ready: boolean): void {
  useEffect(() => {
    if (!ready) return;
    const handle = (r: Notifications.NotificationResponse | null) =>
      r && handleResponse(r).catch((e: unknown) => console.warn('notification response failed', e));
    void Notifications.getLastNotificationResponseAsync().then(handle);
    const sub = Notifications.addNotificationResponseReceivedListener((r) => void handle(r));
    return () => sub.remove();
  }, [ready]);
}
