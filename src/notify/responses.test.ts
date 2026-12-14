import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';
import { renderHook, waitFor } from '@testing-library/react-native';
import { payLatestDue } from '../domain/usecase/ledger';
import type { UseCaseDeps } from '../domain/usecase/ports';
import { snooze } from '../domain/usecase/reminders';
import { handleResponse, routeResponse, useNotificationResponses } from './responses';
import { activate } from './runtime';

const order: string[] = [];
const NOW = 1_000_000_000_000;
const deps = { clock: { now: () => NOW, zone: 'Asia/Tehran' }, settings: { read: () => ({ snoozeMinutes: 10 }) } } as unknown as UseCaseDeps;

jest.mock('expo-notifications', () => ({
  DEFAULT_ACTION_IDENTIFIER: 'expo.modules.notifications.actions.DEFAULT',
  setNotificationHandler: jest.fn(),
  getLastNotificationResponseAsync: jest.fn(async () => null),
  clearLastNotificationResponseAsync: jest.fn(async () => {}),
  addNotificationResponseReceivedListener: jest.fn(() => ({ remove: jest.fn() })),
}));
jest.mock('expo-router', () => ({ router: { push: jest.fn((h: unknown) => order.push(`push:${JSON.stringify(h)}`)) } }));
jest.mock('./runtime', () => ({
  activate: jest.fn(async () => void order.push('catchUp')),
  appDeps: jest.fn(async () => deps),
}));
jest.mock('../feedback/confirm', () => ({ confirmFeedback: jest.fn(async () => void order.push('chime')) }));
jest.mock('../domain/usecase/ledger', () => ({ payLatestDue: jest.fn(async () => { order.push('paid'); return { paymentId: 1, path: 'ROW', finishedLoan: true }; }) }));
jest.mock('../domain/usecase/reminders', () => ({ snooze: jest.fn(async () => true) }));

const TAP = Notifications.DEFAULT_ACTION_IDENTIFIER;
const response = (action: string, data: object, identifier = `n:${action}:${JSON.stringify(data)}`) =>
  ({ actionIdentifier: action, notification: { request: { identifier, content: { data } } } }) as unknown as Notifications.NotificationResponse;

const foreground = jest.mocked(Notifications.setNotificationHandler).mock.calls[0]![0]!;

beforeEach(() => {
  order.length = 0;
  jest.clearAllMocks();
});

describe('response table (§7.5)', () => {
  it.each([
    ['tap due', TAP, { kind: 'due', reminderId: 7 }, { pathname: '/alarm/[id]', params: { id: '7' } }],
    ['tap snooze', TAP, { kind: 'snooze', reminderId: 7 }, { pathname: '/alarm/[id]', params: { id: '7' } }],
    ['tap notice', TAP, { kind: 'notice', reminderId: 7 }, '/'],
    ['tap keep-alive', TAP, { kind: 'keepalive', reminderId: null }, '/'],
    ['SNOOZE_MORE', 'SNOOZE_MORE', { kind: 'due', reminderId: 7 }, { pathname: '/alarm/[id]', params: { id: '7', snooze: '1' } }],
    ['PAID', 'PAID', { kind: 'due', reminderId: 7 }, '/'],
  ])('%s', async (_, action, data, expected) => {
    expect(await routeResponse(deps, action, data)).toEqual(expected);
  });

  it('SNOOZE_DEFAULT snoozes by the default minutes and opens Home', async () => {
    const target = NOW + 10 * 60_000;
    expect(await routeResponse(deps, 'SNOOZE_DEFAULT', { kind: 'due', reminderId: 7 }))
      .toEqual({ pathname: '/', params: { snoozedUntil: String(target) } });
    expect(snooze).toHaveBeenCalledWith(deps, 7, target);
  });

  it('PAID pays the latest due row (L14)', async () => {
    await routeResponse(deps, 'PAID', { kind: 'due', reminderId: 7 });
    expect(payLatestDue).toHaveBeenCalledWith(deps, 7);
  });
});

describe('handling', () => {
  it('runs catch-up before the use case and the navigation', async () => {
    await handleResponse(response('PAID', { kind: 'due', reminderId: 3 }));
    expect(order).toEqual(['catchUp', 'paid', 'chime', 'push:"/"']); // FD05: chime, no dialog, Home
  });

  it('handles the same response only once', async () => {
    const r = response(TAP, { kind: 'due', reminderId: 4 });
    await handleResponse(r);
    await handleResponse(r);
    expect(activate).toHaveBeenCalledTimes(1);
    expect(router.push).toHaveBeenCalledTimes(1);
  });

  it('cold start: the last response is handled once the navigator is ready', async () => {
    jest.mocked(Notifications.getLastNotificationResponseAsync).mockResolvedValueOnce(response(TAP, { kind: 'due', reminderId: 9 }));
    const { rerender } = await renderHook(({ ready }: { ready: boolean }) => useNotificationResponses(ready), { initialProps: { ready: false } });
    expect(Notifications.getLastNotificationResponseAsync).not.toHaveBeenCalled();
    await rerender({ ready: true });
    await waitFor(() => expect(router.push).toHaveBeenCalledWith({ pathname: '/alarm/[id]', params: { id: '9' } }));
    expect(order[0]).toBe('catchUp');
    expect(Notifications.addNotificationResponseReceivedListener).toHaveBeenCalledTimes(1);
  });

  it('foreground: a ringing notification opens the alarm without a banner; a notice shows', async () => {
    const notification = (data: object) => ({ request: { content: { data } } }) as unknown as Notifications.Notification;
    const ring = await foreground.handleNotification(notification({ kind: 'due', reminderId: 5 }));
    expect(ring).toEqual({ shouldShowBanner: false, shouldShowList: false, shouldPlaySound: false, shouldSetBadge: false });
    await waitFor(() => expect(order).toEqual(['catchUp', 'push:{"pathname":"/alarm/[id]","params":{"id":"5"}}']));
    const notice = await foreground.handleNotification(notification({ kind: 'notice', reminderId: 5 }));
    expect(notice.shouldShowBanner).toBe(true);
  });
});
