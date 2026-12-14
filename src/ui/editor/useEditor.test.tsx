import { act, renderHook, waitFor } from '@testing-library/react-native';
import { appDeps } from '../../notify/runtime';
import { jd, at, useCaseDeps as makeDeps } from '../../../test/helpers/useCaseDeps';
import { saveReminder } from '../../domain/usecase/reminders';
import { finance, payment, reminder } from '../../../test/helpers/builders';
import { takeDeleted } from './pendingDelete';
import { useEditor } from './useEditor';

jest.mock('../../notify/runtime', () => ({ appDeps: jest.fn() }));

const setup = async (id: number | null) => {
  const { d } = await makeDeps('1405-08-11 10:00');
  (appDeps as jest.Mock).mockResolvedValue(d);
  const hook = await renderHook(() => useEditor(id));
  await waitFor(() => expect(hook.result.current).not.toBeNull());
  return { ...hook, d };
};

describe('useEditor', () => {
  it('hides errors until the first save attempt, then shows them and does not save', async () => {
    const h = await setup(null);
    expect(h.result.current!.errors).toEqual([]);
    let ok = true;
    await act(async () => { ok = await h.result.current!.save(); });
    expect(ok).toBe(false);
    expect(h.result.current!.errors).toEqual(['TITLE_REQUIRED']);
    expect(await h.d.repos.reminders.all()).toHaveLength(0);
  });

  it('saves a new Weekly reminder through SaveReminder (sync called)', async () => {
    const h = await setup(null);
    await act(async () => h.result.current!.set({ title: 'ورزش', frequency: 'WEEKLY', days: new Set([0, 2]), time: { hour: 18, minute: 30 } }));
    expect(h.result.current!.nextRingAt).toBe(at('1405-08-11 18:30'));
    await act(async () => { await h.result.current!.save(); });
    const [saved] = await h.d.repos.reminders.all();
    expect([saved!.title, saved!.nextTriggerAt]).toEqual(['ورزش', at('1405-08-11 18:30')]);
    expect(h.d.notify.sync).toHaveBeenCalled();
  });

  it('delete removes the reminder and hands it to Home for undo', async () => {
    const { d } = await makeDeps('1405-08-11 10:00');
    const r = await saveReminder(d, reminder({ id: 0, recurrence: { kind: 'DAILY', startDate: jd('1405-08-11') } }));
    (appDeps as jest.Mock).mockResolvedValue(d);
    const hook = await renderHook(() => useEditor(r.ok ? r.id : 0));
    await waitFor(() => expect(hook.result.current).not.toBeNull());
    expect(hook.result.current!.draft.title).toBe('اجاره');
    await act(async () => { await hook.result.current!.remove(); });
    expect(await d.repos.reminders.all()).toHaveLength(0);
    expect(takeDeleted()?.deleted.reminder.title).toBe('اجاره');
    expect(takeDeleted()).toBeNull();
  });

  it('financial: errors from §8.2, saves the finance, day-before state and L12 confirm with unpaid rows', async () => {
    const h = await setup(null);
    await act(async () => h.result.current!.set({ title: 'قسط', frequency: 'MONTHLY', dayOfMonth: 1 }));
    await act(async () => h.result.current!.setFin({ on: true, total: '36', paidBefore: '11' }));
    expect(h.result.current!.notice.kind).toBe('ON');
    expect(h.result.current!.nextInstallment).toEqual({ n: 12, total: 36 });
    expect(h.result.current!.offNeedsConfirm).toBe(false);
    await act(async () => { await h.result.current!.save(); });
    expect(h.result.current!.errors).toEqual(['AMOUNT_REQUIRED']);
    await act(async () => h.result.current!.setFin({ amount: '4200000' }));
    await act(async () => { await h.result.current!.save(); });
    const [saved] = await h.d.repos.reminders.all();
    expect(saved!.finance).toMatchObject({ category: 'INSTALLMENT', amount: 4_200_000, installmentTotal: 36, installmentsPaidBefore: 11 });
    expect(saved!.preNoticeEnabled).toBe(true);
  });

  it('L12: a saved financial reminder with an UNPAID row asks before switching off', async () => {
    const { d } = await makeDeps('1405-08-11 10:00');
    const r = await saveReminder(d, reminder({ id: 0, recurrence: { kind: 'MONTHLY', dayOfMonth: 1 }, finance: finance({ category: 'RENT', amount: 10 }) }));
    const id = r.ok ? r.id : 0;
    await d.repos.payments.save(payment({ id: 0, reminderId: id, status: 'UNPAID' }));
    (appDeps as jest.Mock).mockResolvedValue(d);
    const hook = await renderHook(() => useEditor(id));
    await waitFor(() => expect(hook.result.current).not.toBeNull());
    expect(hook.result.current!.offNeedsConfirm).toBe(true);
    expect(hook.result.current!.draft.fin).toMatchObject({ on: true, category: 'RENT', amount: '10' });
  });
});
