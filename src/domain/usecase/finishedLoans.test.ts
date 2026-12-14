/**
 * @jest-environment node
 */
import { finance, reminder } from '../../../test/helpers/builders';
import { at, useCaseDeps as makeDeps } from '../../../test/helpers/useCaseDeps';
import { completionState } from '../finance/installmentCompletion';
import { catchUp } from './catchUp';
import { completeInstallments, markPaid, undoCompleteInstallments } from './ledger';
import type { UseCaseDeps } from './ports';

const rem = async (d: UseCaseDeps, id: number) => (await d.repos.reminders.get(id))!;

describe('finished loans LV9d–LV9f (Android v1.6 §5)', () => {
  async function lv9c() {
    const deps = await makeDeps('1405-07-30 10:00');
    const id = await deps.d.repos.reminders.save(reminder({
      id: 0, title: 'وام', time: { hour: 10, minute: 0 }, recurrence: { kind: 'MONTHLY', dayOfMonth: 31 },
      nextTriggerAt: at('1405-07-30 10:00'),
      finance: finance({ category: 'INSTALLMENT', amount: 1_000_000, installmentTotal: 12, installmentsPaidBefore: 10 }),
    }));
    await catchUp(deps.d);
    const [row11] = await deps.d.repos.payments.forReminder(id);
    expect(await markPaid(deps.d, row11!.id)).toMatchObject({ finishedLoan: false });
    deps.setNow('1405-08-30 10:00');
    await catchUp(deps.d);
    const row12 = (await deps.d.repos.payments.forReminder(id))[1]!;
    expect(row12).toMatchObject({ status: 'UNPAID', installmentNumber: 12 });
    expect(await rem(deps.d, id)).toMatchObject({ nextTriggerAt: null, enabled: true });
    return { ...deps, id, row12: row12.id };
  }
  const state = async (d: UseCaseDeps, id: number) => completionState(await rem(d, id), await d.repos.payments.forReminder(id));

  it('LV9d: pay row 12 → finishedLoan true; AWAITING_CONFIRMATION', async () => {
    const { d, id, row12 } = await lv9c();
    expect(await markPaid(d, row12)).toEqual({ paymentId: row12, path: 'ROW', finishedLoan: true });
    expect(await state(d, id)).toBe('AWAITING_CONFIRMATION');
  });

  it('LV9e: CompleteInstallments → CONFIRMED; disabled; snooze cleared; rows 11–12 PAID', async () => {
    const { d, id, row12, clock, sync } = await lv9c();
    await markPaid(d, row12);
    await d.repos.reminders.save({ ...(await rem(d, id)), snoozedUntil: at('1405-08-30 10:30') });
    sync.mockClear();
    expect(await completeInstallments(d, id)).toBe(true);
    expect(await rem(d, id)).toMatchObject({ completedAt: clock.now(), enabled: false, snoozedUntil: null });
    expect(await state(d, id)).toBe('CONFIRMED');
    expect((await d.repos.payments.forReminder(id)).map((p) => `${p.installmentNumber} ${p.status}`)).toEqual(['11 PAID', '12 PAID']);
    expect(sync).toHaveBeenCalledTimes(1);
  });

  it('LV9f: undo → AWAITING_CONFIRMATION; enabled again', async () => {
    const { d, id, row12 } = await lv9c();
    await markPaid(d, row12);
    await completeInstallments(d, id);
    expect(await undoCompleteInstallments(d, id)).toBe(true);
    expect(await rem(d, id)).toMatchObject({ completedAt: null, enabled: true });
    expect(await state(d, id)).toBe('AWAITING_CONFIRMATION');
  });

  it('CompleteInstallments is refused while a row is still UNPAID', async () => {
    const { d, id } = await lv9c();
    expect(await completeInstallments(d, id)).toBe(false);
    expect((await rem(d, id)).completedAt).toBeNull();
  });
});
