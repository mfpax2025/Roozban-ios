/**
 * @jest-environment node
 */
import { finance, payment, reminder } from '../../../test/helpers/builders';
import { TEHRAN, at, jd, show, useCaseDeps } from '../../../test/helpers/useCaseDeps';
import type { Reminder } from '../model/reminder';
import { MAX_CATCH_UP, catchUp } from './catchUp';
import type { UseCaseDeps } from './ports';

const ISTANBUL = 'Europe/Istanbul';
const DUBAI = 'Asia/Dubai';

/** Fixture F R2: قسط بانک ملت, Monthly 31 10:00, 36 installments, 10 paid before, P3 = 11/36 PAID. */
async function addR2(d: UseCaseDeps, next = '1405-07-30 10:00') {
  const id = await d.repos.reminders.save(
    reminder({
      id: 0, title: 'قسط بانک ملت', time: { hour: 10, minute: 0 }, recurrence: { kind: 'MONTHLY', dayOfMonth: 31 },
      nextTriggerAt: at(next),
      finance: finance({ category: 'INSTALLMENT', amount: 4_200_000, bank: 'بانک ملت', installmentTotal: 36, installmentsPaidBefore: 10 }),
    }),
  );
  await d.repos.payments.save(
    payment({ id: 0, reminderId: id, dueAt: at('1405-06-31 10:00'), dueEpochDay: jd('1405-06-31'), status: 'PAID',
      paidAt: at('1405-06-31 10:15'), installmentNumber: 11, installmentTotal: 36 }),
  );
  return id;
}

const daily8 = (over: Partial<Reminder> = {}) =>
  reminder({ id: 0, time: { hour: 8, minute: 0 }, recurrence: { kind: 'DAILY', startDate: jd('1405-07-25') }, ...over });

const rows = async (d: UseCaseDeps, id: number, zone = TEHRAN) =>
  (await d.repos.payments.forReminder(id)).map(
    (p) => `${show(p.dueAt, zone)} ${p.status} ${p.installmentNumber}/${p.installmentTotal}`,
  );

const next = async (d: UseCaseDeps, id: number, zone = TEHRAN) => show((await d.repos.reminders.get(id))!.nextTriggerAt, zone);

describe('catchUp — CU01–CU05 (TECHNICAL-iOS §7.6)', () => {
  it('CU01: Daily 08:00, next 07-26 08:00, open 07-26 09:00 → next 07-27 08:00', async () => {
    const { d, sync } = await useCaseDeps('1405-07-26 09:00');
    const id = await d.repos.reminders.save(daily8({ nextTriggerAt: at('1405-07-26 08:00') }));
    await catchUp(d);
    expect(await next(d, id)).toBe('1405-07-27 08:00');
    expect(sync).toHaveBeenCalledTimes(1);
  });

  it('CU02 = LV8: R2, phone off 07-29 → 09-02 10:00: rows 12/36, 13/36 UNPAID; next 09-30 10:00', async () => {
    const { d } = await useCaseDeps('1405-09-02 10:00');
    const id = await addR2(d);
    await catchUp(d);
    expect(await rows(d, id)).toEqual([
      '1405-06-31 10:00 PAID 11/36',
      '1405-07-30 10:00 UNPAID 12/36',
      '1405-08-30 10:00 UNPAID 13/36',
    ]);
    expect(await next(d, id)).toBe('1405-09-30 10:00');
    expect((await d.repos.reminders.get(id))!.enabled).toBe(true);
  });

  it('CU03: Once 07-25 12:00 (R5), open 13:00 → UNPAID row due today; next null; disabled', async () => {
    const { d } = await useCaseDeps('1405-07-25 13:00');
    const id = await d.repos.reminders.save(
      reminder({ id: 0, title: 'قبض برق', time: { hour: 12, minute: 0 }, recurrence: { kind: 'ONCE', date: jd('1405-07-25') },
        nextTriggerAt: at('1405-07-25 12:00'), finance: finance({ category: 'GENERAL', amount: 650_000 }) }),
    );
    await catchUp(d);
    expect(await d.repos.payments.forReminder(id)).toEqual([
      expect.objectContaining({ status: 'UNPAID', dueEpochDay: jd('1405-07-25'), title: 'قبض برق', amount: 650_000,
        category: 'GENERAL', installmentNumber: null, frequency: 'ONCE' }),
    ]);
    expect(await d.repos.reminders.get(id)).toMatchObject({ nextTriggerAt: null, enabled: false });
  });

  it('CU04: snoozed to 10:30, open 10:45 → snooze cleared; regular next unchanged', async () => {
    const { d } = await useCaseDeps('1405-07-25 10:45');
    const id = await d.repos.reminders.save(
      daily8({ nextTriggerAt: at('1405-07-26 08:00'), snoozedUntil: at('1405-07-25 10:30') }),
    );
    await catchUp(d);
    expect((await d.repos.reminders.get(id))!.snoozedUntil).toBeNull();
    expect(await next(d, id)).toBe('1405-07-26 08:00');
  });

  it('CU05: zone Asia/Tehran → Europe/Istanbul, Daily 08:00 → next 08:00 Istanbul time', async () => {
    const { d, store } = await useCaseDeps('1405-07-25 10:00', ISTANBUL, { lastZone: TEHRAN });
    const id = await d.repos.reminders.save(daily8({ nextTriggerAt: at('1405-07-26 08:00', TEHRAN) }));
    await catchUp(d);
    expect(await next(d, id, ISTANBUL)).toBe('1405-07-26 08:00');
    expect(store.lastZone).toBe(ISTANBUL);
  });
});

describe('catchUp — ledger rows (Android v1.1 L01–L04, L13; v1.6 §5)', () => {
  it('LV5: R2 fires at 07-30 10:00 → UNPAID 12/36 due 07-30; next 08-30 10:00', async () => {
    const { d } = await useCaseDeps('1405-07-30 10:00');
    const id = await addR2(d);
    await catchUp(d);
    expect((await rows(d, id))[1]).toBe('1405-07-30 10:00 UNPAID 12/36');
    expect(await next(d, id)).toBe('1405-08-30 10:00');
  });

  it('LV9b, LV9c: total 12, paidBefore 10 → 11/12, then 12/12 with next null and enabled true', async () => {
    const { d, setNow } = await useCaseDeps('1405-07-30 10:00');
    const id = await d.repos.reminders.save(
      reminder({ id: 0, time: { hour: 10, minute: 0 }, recurrence: { kind: 'MONTHLY', dayOfMonth: 31 },
        nextTriggerAt: at('1405-07-30 10:00'),
        finance: finance({ category: 'INSTALLMENT', amount: 1_000_000, installmentTotal: 12, installmentsPaidBefore: 10 }) }),
    );
    await catchUp(d);
    expect(await rows(d, id)).toEqual(['1405-07-30 10:00 UNPAID 11/12']);
    expect(await next(d, id)).toBe('1405-08-30 10:00');
    setNow('1405-08-30 10:00');
    await catchUp(d);
    expect((await rows(d, id))[1]).toBe('1405-08-30 10:00 UNPAID 12/12');
    expect(await d.repos.reminders.get(id)).toMatchObject({ nextTriggerAt: null, enabled: true });
    setNow('1405-10-30 10:00');
    await catchUp(d);
    expect(await rows(d, id)).toHaveLength(2);
  });

  it('a snooze fire makes no row (L02)', async () => {
    const { d } = await useCaseDeps('1405-07-25 10:45');
    const id = await d.repos.reminders.save(
      reminder({ id: 0, recurrence: { kind: 'MONTHLY', dayOfMonth: 1 }, time: { hour: 9, minute: 0 },
        nextTriggerAt: at('1405-08-01 09:00'), snoozedUntil: at('1405-07-25 10:30'),
        finance: finance({ category: 'RENT', amount: 15_000_000 }) }),
    );
    await catchUp(d);
    expect(await d.repos.payments.forReminder(id)).toEqual([]);
    expect((await d.repos.reminders.get(id))!.snoozedUntil).toBeNull();
  });

  it(`makes at most ${MAX_CATCH_UP} rows per reminder per run, and never a duplicate`, async () => {
    const { d } = await useCaseDeps('1405-07-25 10:00');
    const id = await d.repos.reminders.save(
      reminder({ id: 0, recurrence: { kind: 'MONTHLY', dayOfMonth: 1 }, time: { hour: 9, minute: 0 },
        nextTriggerAt: at('1402-01-01 09:00'), finance: finance({ category: 'RENT', amount: 1 }) }),
    );
    await catchUp(d);
    expect(await d.repos.payments.forReminder(id)).toHaveLength(MAX_CATCH_UP);
    await catchUp(d);
    await catchUp(d);
    const all = await d.repos.payments.forReminder(id);
    expect(all).toHaveLength(43); // 1402-01 … 1405-07
    expect(new Set(all.map((p) => p.dueEpochDay)).size).toBe(43);
    expect(await next(d, id)).toBe('1405-08-01 09:00');
  });

  it('zone change keeps a financial due date on its local day and time', async () => {
    const { d } = await useCaseDeps('1405-07-30 09:00', ISTANBUL, { lastZone: TEHRAN });
    const id = await addR2(d);
    await catchUp(d);
    expect(await next(d, id, ISTANBUL)).toBe('1405-07-30 10:00');
    expect(await d.repos.payments.forReminder(id)).toHaveLength(1);
  });

  it('zone change: a due date already past in the new zone gets its row, then advances', async () => {
    const { d } = await useCaseDeps('1405-07-30 10:15', DUBAI, { lastZone: TEHRAN }); // = 09:45 Tehran
    const id = await addR2(d);
    await catchUp(d);
    expect((await rows(d, id, DUBAI))[1]).toBe('1405-07-30 10:00 UNPAID 12/36');
    expect(await next(d, id, DUBAI)).toBe('1405-08-30 10:00');
  });

  it('zone change: a non-financial Once now past is disabled; disabled reminders untouched', async () => {
    const { d } = await useCaseDeps('1405-07-25 10:30', DUBAI, { lastZone: TEHRAN }); // = 10:00 Tehran
    const once = await d.repos.reminders.save(
      reminder({ id: 0, time: { hour: 10, minute: 15 }, recurrence: { kind: 'ONCE', date: jd('1405-07-25') },
        nextTriggerAt: at('1405-07-25 10:15', TEHRAN) }),
    );
    const off = await d.repos.reminders.save(daily8({ enabled: false, nextTriggerAt: at('1405-07-20 08:00') }));
    await catchUp(d);
    expect(await d.repos.reminders.get(once)).toMatchObject({ enabled: false, nextTriggerAt: null });
    expect((await d.repos.reminders.get(off))!.nextTriggerAt).toBe(at('1405-07-20 08:00'));
  });

  it('first run (no last zone) only stores the zone', async () => {
    const { d, store } = await useCaseDeps('1405-07-25 10:00', TEHRAN, { lastZone: '' });
    const id = await d.repos.reminders.save(daily8({ nextTriggerAt: at('1405-07-26 08:00') }));
    await catchUp(d);
    expect(await next(d, id)).toBe('1405-07-26 08:00');
    expect(store.lastZone).toBe(TEHRAN);
  });
});
