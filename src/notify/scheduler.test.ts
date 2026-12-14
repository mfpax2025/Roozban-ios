/**
 * @jest-environment node
 */
import * as Notifications from 'expo-notifications';
import { finance, reminder } from '../../test/helpers/builders';
import { at, jd, useCaseDeps as makeDeps } from '../../test/helpers/useCaseDeps';
import { MAX_PENDING } from './plan';
import { createScheduler } from './scheduler';

jest.mock('expo-notifications', () => ({
  SchedulableTriggerInputTypes: { DATE: 'date' },
  getAllScheduledNotificationsAsync: jest.fn(),
  cancelScheduledNotificationAsync: jest.fn(async () => {}),
  scheduleNotificationAsync: jest.fn(async () => ''),
  setNotificationCategoryAsync: jest.fn(async () => null),
}));

const N = jest.mocked(Notifications);
const pending = (identifier: string, title: string, body: string) =>
  ({ identifier, content: { title, body }, trigger: null }) as unknown as Notifications.NotificationRequest;

async function setup() {
  const { d } = await makeDeps('1405-07-25 10:00');
  const daily = (hour: number, sound = true) =>
    reminder({ id: 0, title: `ساعت ${hour}`, time: { hour, minute: 0 }, recurrence: { kind: 'DAILY', startDate: jd('1405-07-01') },
      nextTriggerAt: at(`1405-07-25 ${hour}:00`), soundEnabled: sound });
  const a = await d.repos.reminders.save(daily(13, false));
  const b = await d.repos.reminders.save(daily(21));
  const c = await d.repos.reminders.save(
    reminder({ id: 0, title: 'اجاره', time: { hour: 9, minute: 0 }, recurrence: { kind: 'MONTHLY', dayOfMonth: 1 },
      nextTriggerAt: at('1405-08-01 09:00'), soundEnabled: true, finance: finance({ category: 'RENT', amount: 100 }) }),
  );
  const { notify, ...base } = d;
  void notify;
  return { d: base, a, b, c, scheduler: createScheduler(base) };
}

beforeEach(() => {
  jest.clearAllMocks();
});

describe('scheduler.sync() — diff by identifier (TECHNICAL-iOS §7.3)', () => {
  it('cancels missing and changed requests, keeps unchanged ones, schedules the rest with DATE triggers', async () => {
    const { a, b, scheduler } = await setup();
    const keep = `due:${b}:${at('1405-07-25 21:00')}`;
    const changed = `due:${a}:${at('1405-07-25 13:00')}`;
    N.getAllScheduledNotificationsAsync.mockResolvedValue([
      pending('due:999:1', 'x', 'y'),
      pending(keep, 'ساعت 21', 'شنبه ۲۵ مهر ۱۴۰۵، ۲۱:۰۰'),
      pending(changed, 'old title', 'شنبه ۲۵ مهر ۱۴۰۵، ۱۳:۰۰'),
    ]);
    await scheduler.sync();
    expect(N.cancelScheduledNotificationAsync.mock.calls.map((c) => c[0])).toEqual(['due:999:1', changed]);
    const scheduled = N.scheduleNotificationAsync.mock.calls.map((c) => c[0]);
    const ids = scheduled.map((s) => s.identifier);
    expect(ids).not.toContain(keep);
    expect(ids).toContain(changed);
    expect(scheduled.length + 1).toBeLessThanOrEqual(MAX_PENDING);
    const first = scheduled.find((s) => s.identifier === changed)!;
    expect(first.trigger).toEqual({ type: 'date', date: at('1405-07-25 13:00') });
    expect(first.content).toMatchObject({
      title: 'ساعت 13', sound: false, categoryIdentifier: 'alarm', data: { kind: 'due', reminderId: a, at: at('1405-07-25 13:00') },
    });
  });

  it('never more than 60 pending: plan of 60 with an empty system list → 60 scheduled', async () => {
    const { scheduler } = await setup();
    N.getAllScheduledNotificationsAsync.mockResolvedValue([]);
    await scheduler.sync();
    expect(N.scheduleNotificationAsync).toHaveBeenCalledTimes(MAX_PENDING);
    const last = N.scheduleNotificationAsync.mock.calls.at(-1)![0];
    expect(last.identifier).toMatch(/^keepalive:/);
    expect(last.content).not.toHaveProperty('categoryIdentifier');
  });

  it('financial due → alarm_fin; notice → no category, default sound', async () => {
    const { c, scheduler } = await setup();
    N.getAllScheduledNotificationsAsync.mockResolvedValue([]);
    await scheduler.sync();
    const all = N.scheduleNotificationAsync.mock.calls.map((x) => x[0]);
    const notice = all.find((s) => s.identifier === `notice:${c}:${at('1405-07-30 09:00')}`);
    const due = all.find((s) => s.identifier === `due:${c}:${at('1405-08-01 09:00')}`);
    expect(due?.content).toMatchObject({ categoryIdentifier: 'alarm_fin', sound: 'default' });
    expect(notice?.content).toMatchObject({ title: 'فردا سررسید: اجاره', sound: 'default' });
    expect(notice?.content).not.toHaveProperty('categoryIdentifier');
  });

  it('registers the three categories once; again after the default snooze changes', async () => {
    const { d, scheduler } = await setup();
    N.getAllScheduledNotificationsAsync.mockResolvedValue([]);
    d.settings.write('snoozeMinutes', 15); // differs from what earlier tests registered
    await scheduler.sync();
    await scheduler.sync();
    expect(N.setNotificationCategoryAsync).toHaveBeenCalledTimes(3);
    const titles = (id: string) => N.setNotificationCategoryAsync.mock.calls.filter((x) => x[0] === id).at(-1)![1]
      .map((x) => [x.identifier, x.buttonTitle, x.options?.opensAppToForeground]);
    expect(titles('alarm_fin_received')).toEqual([
      ['PAID', 'وصول شد', true], ['SNOOZE_DEFAULT', 'تعویق ۱۵ دقیقه', true], ['SNOOZE_MORE', 'تعویق…', true],
    ]);
    expect(titles('alarm').map((x) => x[0])).toEqual(['SNOOZE_DEFAULT', 'SNOOZE_MORE']);
    expect(titles('alarm_fin')[0]).toEqual(['PAID', 'پرداخت شد', true]);
    d.settings.write('snoozeMinutes', 120);
    await scheduler.sync();
    expect(N.setNotificationCategoryAsync).toHaveBeenCalledTimes(6);
    expect(titles('alarm')[0]![1]).toBe('تعویق ۲ ساعت');
  });

  it('errors are logged, never thrown', async () => {
    const { scheduler } = await setup();
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    N.getAllScheduledNotificationsAsync.mockRejectedValue(new Error('boom'));
    await expect(scheduler.sync()).resolves.toBeUndefined();
    expect(warn).toHaveBeenCalled();
    warn.mockRestore();
  });
});
