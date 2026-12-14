/**
 * @jest-environment node
 */
import { NOW_F, seedFixtureF } from '../../../test/fixtures/fixtureF';
import { at, jd, show, useCaseDeps as makeDeps } from '../../../test/helpers/useCaseDeps';
import { toLocal } from '../../core/zone';
import { catchUp } from './catchUp';
import {
  canMarkUnpaid, markPaid, markUnpaid, payDueToday, payLatestDue, undoPaid,
} from './ledger';
import type { UseCaseDeps } from './ports';
import { deleteReminder, restoreReminder } from './reminders';

async function fixture(now = NOW_F) {
  const deps = await makeDeps(now);
  return { ...deps, f: await seedFixtureF(deps.d) };
}

const today = (d: UseCaseDeps) => toLocal(d.clock.now(), d.clock.zone).epochDay;
/** «معوق»: UNPAID rows due before today, oldest first, as [paymentId, days late]. */
const overdue = async (d: UseCaseDeps) =>
  (await d.repos.payments.all())
    .filter((p) => p.status === 'UNPAID' && p.dueEpochDay < today(d))
    .sort((a, b) => a.dueEpochDay - b.dueEpochDay)
    .map((p) => [p.id, today(d) - p.dueEpochDay]);
const rem = async (d: UseCaseDeps, id: number) => (await d.repos.reminders.get(id))!;
const pay = async (d: UseCaseDeps, id: number) => (await d.repos.payments.get(id))!;
const rowsOf = async (d: UseCaseDeps, id: number) =>
  (await d.repos.payments.forReminder(id)).map((p) => `${show(p.dueAt)} ${p.status} ${p.installmentNumber}/${p.installmentTotal}`);

describe('ledger on fixture F (Android v1.1 §4.3, v1.2 §7.1, v1.6 §5)', () => {
  it('LV1 (ledger part): «معوق» = P4 (36), P5 (5), P6 (2); R4 and R7 finished (disabled, no next)', async () => {
    const { d, f } = await fixture();
    expect(await overdue(d)).toEqual([[f.p.P4, 36], [f.p.P5, 5], [f.p.P6, 2]]);
    for (const id of [f.r.R4, f.r.R7]) expect(await rem(d, id)).toMatchObject({ enabled: false, nextTriggerAt: null });
  });

  it('LV2: pay P6 (L05) → PAID at now; R4 unchanged; «معوق» = P4, P5; sync', async () => {
    const { d, f, sync } = await fixture();
    const r4 = await rem(d, f.r.R4);
    expect(await markPaid(d, f.p.P6)).toEqual({ paymentId: f.p.P6, path: 'ROW', finishedLoan: false });
    expect(await pay(d, f.p.P6)).toMatchObject({ status: 'PAID', paidAt: at(NOW_F) });
    expect(await rem(d, f.r.R4)).toEqual(r4);
    expect(await overdue(d)).toEqual([[f.p.P4, 36], [f.p.P5, 5]]);
    expect(sync).toHaveBeenCalledTimes(1);
  });

  it('a PAID row cannot be paid again; nothing written', async () => {
    const { d, f, sync } = await fixture();
    expect(await markPaid(d, f.p.P2)).toBeNull();
    expect(sync).not.toHaveBeenCalled();
  });

  it('LV3 / PY03: no paying early — R1 (due 08-01) cannot be paid on 07-25', async () => {
    const { d, f, sync } = await fixture();
    expect(await payDueToday(d, f.r.R1)).toBeNull();
    expect(await rowsOf(d, f.r.R1)).toHaveLength(2);
    expect(show((await rem(d, f.r.R1)).nextTriggerAt)).toBe('1405-08-01 09:00');
    expect(sync).not.toHaveBeenCalled();
  });

  it('LV3 on the due day (08-01 08:00, before the alarm): PAID row 08-01; next 09-01 09:00', async () => {
    const { d, f } = await fixture('1405-08-01 08:00');
    const paid = (await payDueToday(d, f.r.R1))!;
    expect(paid.path).toBe('DUE_TODAY');
    expect(await pay(d, paid.paymentId)).toMatchObject({ status: 'PAID', paidAt: at('1405-08-01 08:00'),
      dueAt: at('1405-08-01 09:00'), dueEpochDay: jd('1405-08-01') });
    expect(show((await rem(d, f.r.R1)).nextTriggerAt)).toBe('1405-09-01 09:00');
  });

  it('LV4: undo LV3 (L08) → row deleted; next 08-01 09:00', async () => {
    const { d, f } = await fixture('1405-08-01 08:00');
    const paid = (await payDueToday(d, f.r.R1))!;
    expect(await undoPaid(d, paid)).toBe('OK');
    expect(await d.repos.payments.get(paid.paymentId)).toBeNull();
    expect(await rem(d, f.r.R1)).toMatchObject({ enabled: true, nextTriggerAt: at('1405-08-01 09:00') });
  });

  it('LV5: R2 fires at 07-30 10:00 (L01) → UNPAID 12/36 due 07-30; next 08-30 10:00', async () => {
    const { d, f, setNow } = await fixture();
    setNow('1405-07-30 10:00');
    await catchUp(d);
    expect(await rowsOf(d, f.r.R2)).toEqual(['1405-06-31 10:00 PAID 11/36', '1405-07-30 10:00 UNPAID 12/36']);
    expect(show((await rem(d, f.r.R2)).nextTriggerAt)).toBe('1405-08-30 10:00');
  });

  it('LV6: delete R3 (L10) → P4, P5 deleted; undo restores R3 + P4 + P5', async () => {
    const { d, f } = await fixture();
    const deleted = (await deleteReminder(d, f.r.R3))!;
    expect(await d.repos.payments.forReminder(f.r.R3)).toEqual([]);
    await restoreReminder(d, deleted);
    expect(await rem(d, f.r.R3)).toBeTruthy();
    expect((await d.repos.payments.forReminder(f.r.R3)).map((p) => p.id)).toEqual([f.p.P4, f.p.P5]);
  });

  it('LV7: archive unmark P2 (L09, due ≤ today) → UNPAID, in «معوق» with 24 days', async () => {
    const { d, f } = await fixture();
    expect(await markUnpaid(d, f.p.P2)).toBe('OK');
    expect(await pay(d, f.p.P2)).toMatchObject({ status: 'UNPAID', paidAt: null });
    expect(await overdue(d)).toContainEqual([f.p.P2, 24]);
  });

  it('OR01: PAID record, reminder exists → «علامت پرداخت‌نشده» offered', async () => {
    const { d, f } = await fixture();
    expect(await canMarkUnpaid(d, await pay(d, f.p.P2))).toBe(true);
    expect(await canMarkUnpaid(d, await pay(d, f.p.P4))).toBe(false);
  });

  it('OR02: PAID record, reminder deleted → not offered; MarkUnpaid = REMINDER_GONE, nothing changes', async () => {
    const { d, f, sync } = await fixture();
    await deleteReminder(d, f.r.R1);
    sync.mockClear();
    const before = await pay(d, f.p.P1);
    expect(await canMarkUnpaid(d, before)).toBe(false);
    expect(await markUnpaid(d, f.p.P1)).toBe('REMINDER_GONE');
    expect(await pay(d, f.p.P1)).toEqual(before);
    expect(sync).not.toHaveBeenCalled();
  });

  it('UN01: pay R5 (due today) → delete R5 → undo → REMINDER_GONE; payment and photos unchanged', async () => {
    const { d, f } = await fixture();
    const paid = (await payDueToday(d, f.r.R5))!;
    const photo = await d.repos.attachments.save({ id: 0, ownerType: 'PAYMENT', ownerId: paid.paymentId,
      storage: 'INTERNAL', location: 'a.jpg', width: 1, height: 1, sizeBytes: 1, position: 0, createdAt: at(NOW_F) });
    await deleteReminder(d, f.r.R5);
    const before = await pay(d, paid.paymentId);
    expect(await undoPaid(d, paid)).toBe('REMINDER_GONE');
    expect(await pay(d, paid.paymentId)).toEqual(before);
    expect(before.status).toBe('PAID');
    expect(await d.repos.attachments.get(photo)).toBeTruthy();
  });

  it('undo of L05 (snackbar) → L07: UNPAID again', async () => {
    const { d, f } = await fixture();
    const paid = (await markPaid(d, f.p.P6))!;
    expect(await undoPaid(d, paid)).toBe('OK');
    expect(await pay(d, f.p.P6)).toMatchObject({ status: 'UNPAID', paidAt: null });
  });

  it('SS01: MaterializeDue for R4 → the row carries R4 check facts and ONCE', async () => {
    const { d, f } = await fixture();
    expect(await pay(d, f.p.P6)).toMatchObject({ bank: 'بانک سامان', checkNumber: '742118',
      sayadId: '1234567890123456', checkDirection: 'ISSUED', frequency: 'ONCE' });
    await d.repos.payments.delete(f.p.P6);
    await d.repos.reminders.save({ ...(await rem(d, f.r.R4)), enabled: true, nextTriggerAt: at('1405-07-23 09:00') });
    await catchUp(d);
    expect(await d.repos.payments.forReminder(f.r.R4)).toEqual([expect.objectContaining({ status: 'UNPAID',
      bank: 'بانک سامان', checkNumber: '742118', sayadId: '1234567890123456', counterparty: '', frequency: 'ONCE' })]);
  });

  it('SS02: pay R5 on its due day → row with frequency ONCE, bank empty (NULL); R5 done (Once rule)', async () => {
    const { d, f } = await fixture();
    const paid = (await payDueToday(d, f.r.R5))!;
    expect(await pay(d, paid.paymentId)).toMatchObject({ frequency: 'ONCE', bank: '', title: 'قبض برق',
      amount: 650_000, category: 'GENERAL', dueAt: at('1405-07-25 12:00'), status: 'PAID' });
    expect(await rem(d, f.r.R5)).toMatchObject({ nextTriggerAt: null, enabled: false });
  });

  it('due-today pay: one row per tap — a second tap is a no-op', async () => {
    const { d, f } = await fixture();
    await payDueToday(d, f.r.R5);
    expect(await payDueToday(d, f.r.R5)).toBeNull();
    expect(await d.repos.payments.forReminder(f.r.R5)).toHaveLength(1);
  });

  it('L14: Paid from the alarm pays the latest UNPAID row due by now; none → no-op', async () => {
    const { d, f } = await fixture();
    expect((await payLatestDue(d, f.r.R3))!.paymentId).toBe(f.p.P5);
    expect((await pay(d, f.p.P4)).status).toBe('UNPAID');
    expect(await payLatestDue(d, f.r.R1)).toBeNull();
  });
});
