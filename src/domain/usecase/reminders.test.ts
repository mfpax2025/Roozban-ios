/**
 * @jest-environment node
 */
import { finance, payment, reminder } from '../../../test/helpers/builders';
import { at, jd, show, useCaseDeps } from '../../../test/helpers/useCaseDeps';
import type { Reminder } from '../model/reminder';
import type { UseCaseDeps } from './ports';
import { deleteReminder, dismiss, restoreReminder, saveReminder, setEnabled, snooze } from './reminders';

const NOW = '1405-07-25 10:00';
const MIN = 60_000;

const daily8 = (over: Partial<Reminder> = {}) =>
  reminder({ id: 0, time: { hour: 8, minute: 0 }, recurrence: { kind: 'DAILY', startDate: jd('1405-07-25') },
    nextTriggerAt: null, ...over });
const once = (date: string, hour: number, over: Partial<Reminder> = {}) =>
  reminder({ id: 0, time: { hour, minute: 0 }, recurrence: { kind: 'ONCE', date: jd(date) }, nextTriggerAt: null, ...over });
const get = async (d: UseCaseDeps, id: number) => (await d.repos.reminders.get(id))!;
const saved = async (d: UseCaseDeps, r: Reminder) => {
  const result = await saveReminder(d, r);
  if (!result.ok) throw new Error(result.error);
  return result.id;
};

describe('SaveReminder (Android v1.0 §6.4, v1.3 ALIGNMENT #8, v1.1 L12)', () => {
  it('new: next = next(rule, now), snooze null, enabled, created now; then sync', async () => {
    const { d, sync, clock } = await useCaseDeps(NOW);
    const id = await saved(d, daily8({ enabled: false, snoozedUntil: at('1405-07-25 10:30') }));
    expect(await get(d, id)).toMatchObject({ enabled: true, snoozedUntil: null, createdAt: clock.now(), updatedAt: clock.now() });
    expect(show((await get(d, id)).nextTriggerAt)).toBe('1405-07-26 08:00');
    expect(sync).toHaveBeenCalledTimes(1);
  });

  it('edit: recomputed, snooze cleared, createdAt kept', async () => {
    const { d, setNow } = await useCaseDeps(NOW);
    const id = await saved(d, daily8());
    await snooze(d, id, at('1405-07-25 10:30'));
    setNow('1405-07-25 11:00');
    await saved(d, { ...(await get(d, id)), time: { hour: 18, minute: 30 } });
    const r = await get(d, id);
    expect(show(r.nextTriggerAt)).toBe('1405-07-25 18:30');
    expect(r.snoozedUntil).toBeNull();
    expect(r.createdAt).toBe(at(NOW));
  });

  it('a non-financial Once in the past is rejected and nothing is saved', async () => {
    const { d, sync } = await useCaseDeps(NOW);
    expect(await saveReminder(d, once('1405-07-25', 9))).toEqual({ ok: false, error: 'ONCE_IN_PAST' });
    expect(await d.repos.reminders.all()).toEqual([]);
    expect(sync).not.toHaveBeenCalled();
  });

  it('a financial Once in the past is saved disabled with its UNPAID (overdue) row', async () => {
    const { d } = await useCaseDeps(NOW);
    const id = await saved(d, once('1405-07-23', 9, { finance: finance({ category: 'CHECK', checkDirection: 'ISSUED', amount: 22_000_000 }) }));
    expect(await get(d, id)).toMatchObject({ enabled: false, nextTriggerAt: null });
    expect(await d.repos.payments.forReminder(id)).toEqual([
      expect.objectContaining({ status: 'UNPAID', dueAt: at('1405-07-23 09:00'), dueEpochDay: jd('1405-07-23') }),
    ]);
  });

  it('editing a completed financial reminder keeps it disabled and makes no row', async () => {
    const { d } = await useCaseDeps(NOW);
    const id = await saved(d, once('1405-07-23', 9, { finance: finance({ category: 'GENERAL', amount: 5 }) }));
    await saved(d, { ...(await get(d, id)), title: 'قبض گاز', recurrence: { kind: 'MONTHLY', dayOfMonth: 1 } });
    expect(await get(d, id)).toMatchObject({ title: 'قبض گاز', enabled: false, nextTriggerAt: null });
    expect(await d.repos.payments.forReminder(id)).toHaveLength(1);
  });

  it('L12: turning finance off deletes UNPAID rows and keeps PAID ones', async () => {
    const { d } = await useCaseDeps(NOW);
    const id = await saved(d, daily8({ finance: finance({ category: 'GENERAL', amount: 5 }) }));
    await d.repos.payments.save(payment({ id: 0, reminderId: id, dueEpochDay: 1, status: 'PAID', paidAt: 1 }));
    await d.repos.payments.save(payment({ id: 0, reminderId: id, dueEpochDay: 2 }));
    await saved(d, { ...(await get(d, id)), finance: null });
    expect((await d.repos.payments.forReminder(id)).map((p) => p.status)).toEqual(['PAID']);
  });
});

describe('SetEnabled', () => {
  it('disable: enabled false, snooze cleared, next kept for display', async () => {
    const { d, sync } = await useCaseDeps(NOW);
    const id = await saved(d, daily8());
    await snooze(d, id, at('1405-07-25 10:30'));
    expect(await setEnabled(d, id, false)).toBe(true);
    expect(await get(d, id)).toMatchObject({ enabled: false, snoozedUntil: null, nextTriggerAt: at('1405-07-26 08:00') });
    expect(sync).toHaveBeenCalledTimes(3);
  });

  it('enable: next = next(rule, now)', async () => {
    const { d, setNow } = await useCaseDeps(NOW);
    const id = await saved(d, daily8());
    await setEnabled(d, id, false);
    setNow('1405-07-28 09:00');
    expect(await setEnabled(d, id, true)).toBe(true);
    expect(show((await get(d, id)).nextTriggerAt)).toBe('1405-07-29 08:00');
  });

  it('enable a Once now in the past: stays disabled, returns false', async () => {
    const { d, setNow } = await useCaseDeps(NOW);
    const id = await saved(d, once('1405-07-25', 12));
    await setEnabled(d, id, false);
    setNow('1405-07-25 13:00');
    expect(await setEnabled(d, id, true)).toBe(false);
    expect((await get(d, id)).enabled).toBe(false);
  });
});

describe('Snooze and Dismiss', () => {
  it('only now < target ≤ now + 24 h; re-enables a disabled reminder', async () => {
    const { d } = await useCaseDeps(NOW);
    const id = await saved(d, once('1405-07-25', 12));
    await setEnabled(d, id, false);
    expect(await snooze(d, id, at(NOW))).toBe(false);
    expect(await snooze(d, id, at(NOW) + 24 * 60 * MIN + 1)).toBe(false);
    expect(await snooze(d, 999, at(NOW) + MIN)).toBe(false);
    expect(await snooze(d, id, at(NOW) + 24 * 60 * MIN)).toBe(true);
    expect(await get(d, id)).toMatchObject({ enabled: true, snoozedUntil: at(NOW) + 24 * 60 * MIN });
  });

  it('Dismiss consumes the occurrence that rang (fire time = catch-up on iOS)', async () => {
    const { d, setNow, sync } = await useCaseDeps(NOW);
    const id = await saved(d, daily8());
    setNow('1405-07-26 08:00');
    await dismiss(d);
    expect(show((await get(d, id)).nextTriggerAt)).toBe('1405-07-27 08:00');
    expect(sync).toHaveBeenCalledTimes(2);
  });
});

describe('DeleteReminder and RestoreReminder (L10, LV6)', () => {
  it('deletes the reminder and its UNPAID rows, keeps PAID; undo restores same id and rows', async () => {
    const { d } = await useCaseDeps(NOW);
    const id = await saved(d, reminder({ id: 0, title: 'قسط وام مسکن', time: { hour: 9, minute: 0 },
      recurrence: { kind: 'MONTHLY', dayOfMonth: 20 },
      finance: finance({ category: 'INSTALLMENT', amount: 8_500_000, installmentTotal: 60, installmentsPaidBefore: 5 }) }));
    const p4 = await d.repos.payments.save(payment({ id: 0, reminderId: id, dueEpochDay: jd('1405-06-20'), installmentNumber: 6 }));
    const p5 = await d.repos.payments.save(payment({ id: 0, reminderId: id, dueEpochDay: jd('1405-07-20'), installmentNumber: 7 }));
    const paid = await d.repos.payments.save(payment({ id: 0, reminderId: id, dueEpochDay: jd('1405-05-20'), status: 'PAID', paidAt: 1 }));
    const deleted = (await deleteReminder(d, id))!;
    expect(await d.repos.reminders.get(id)).toBeNull();
    expect((await d.repos.payments.all()).map((p) => p.id)).toEqual([paid]);
    expect(deleted.unpaid.map((p) => p.id)).toEqual([p4, p5]);
    await restoreReminder(d, deleted);
    expect(await get(d, id)).toMatchObject({ title: 'قسط وام مسکن', enabled: true });
    expect(show((await get(d, id)).nextTriggerAt)).toBe('1405-08-20 09:00');
    expect((await d.repos.payments.forReminder(id)).map((p) => p.id).sort()).toEqual([p4, p5, paid].sort());
    expect(await deleteReminder(d, 999)).toBeNull();
  });

  it('undo of a Once whose time passed meanwhile: restored disabled', async () => {
    const { d, setNow } = await useCaseDeps(NOW);
    const id = await saved(d, once('1405-07-25', 12));
    const deleted = (await deleteReminder(d, id))!;
    setNow('1405-07-25 12:01');
    await restoreReminder(d, deleted);
    expect(await get(d, id)).toMatchObject({ enabled: false, nextTriggerAt: null });
  });
});
