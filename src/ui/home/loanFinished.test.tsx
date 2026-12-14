import { act, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react-native';
import { finance, reminder } from '../../../test/helpers/builders';
import { at, useCaseDeps as makeDeps } from '../../../test/helpers/useCaseDeps';
import { confirmFeedback } from '../../feedback/confirm';
import { catchUp } from '../../domain/usecase/catchUp';
import { payLatestDue } from '../../domain/usecase/ledger';
import { setLanguage, t } from '../../i18n/t';
import { appDeps } from '../../notify/runtime';
import { LoanFinishedDialog } from '../components/LoanFinishedDialog';
import { ThemeProvider } from '../theme';
import { useHome } from './useHome';

jest.mock('expo-router', () => ({ useFocusEffect: (cb: () => void) => jest.requireActual('react').useEffect(cb, [cb]) }));
jest.mock('../../notify/runtime', () => ({ appDeps: jest.fn(), activate: jest.fn(async () => {}) }));
jest.mock('../../feedback/confirm', () => ({ confirmFeedback: jest.fn(async () => {}), dismissHaptic: jest.fn() }));
beforeEach(() => { setLanguage('fa'); jest.clearAllMocks(); });

/** LV9c: the 12th of 12 installments is UNPAID and due. */
async function lastInstallment() {
  const deps = await makeDeps('1405-07-30 10:00');
  const id = await deps.d.repos.reminders.save(reminder({
    id: 0, title: 'وام', time: { hour: 10, minute: 0 }, recurrence: { kind: 'MONTHLY', dayOfMonth: 31 }, nextTriggerAt: at('1405-07-30 10:00'),
    finance: finance({ category: 'INSTALLMENT', amount: 1_000_000, installmentTotal: 12, installmentsPaidBefore: 11 }),
  }));
  await catchUp(deps.d);
  (appDeps as jest.Mock).mockResolvedValue(deps.d);
  const hook = await renderHook(() => useHome());
  await waitFor(() => expect(hook.result.current.data).not.toBeNull());
  const row = (await deps.d.repos.payments.forReminder(id))[0]!;
  const finished = () => hook.result.current.data!.sections.find((s) => s.id === 'finished')?.items.map((i) => i.id) ?? [];
  return { ...hook, d: deps.d, id, row, finished };
}
const h = <T,>(x: { result: { current: T } }) => x.result.current;

describe('finished-loan flows (Android v1.6 §6.2, adapted)', () => {
  it('FD01: Paid on the final installment → chime + dialog, no undo snackbar', async () => {
    const x = await lastInstallment();
    await act(() => h(x).markPaid(x.row.id));
    await waitFor(() => expect(h(x).loan).toEqual({ id: x.id, title: 'وام', total: 12 }));
    expect(confirmFeedback).toHaveBeenCalledTimes(1);
    expect(h(x).snack).toBeNull();
    expect(x.finished()).toEqual([x.id]);
  });

  it('FD02 + FD03: «پایان یادآور» → card leaves, snackbar «یادآور به پایان رسید»; undo brings the card back', async () => {
    const x = await lastInstallment();
    await act(() => h(x).markPaid(x.row.id));
    await waitFor(() => expect(h(x).loan).not.toBeNull());
    await act(async () => { h(x).closeLoan(); await h(x).finish(x.id); }); // what the dialog's confirm does
    expect(h(x).loan).toBeNull();
    expect(x.finished()).toEqual([]);
    expect(h(x).snack?.message).toBe('یادآور به پایان رسید');
    await act(() => h(x).snack!.action!.run());
    expect(x.finished()).toEqual([x.id]);
  });

  it('FD04: «بعداً» → the card stays in «اقساط تمام‌شده», no snackbar', async () => {
    const x = await lastInstallment();
    await act(() => h(x).markPaid(x.row.id));
    await waitFor(() => expect(h(x).loan).not.toBeNull());
    await act(async () => h(x).closeLoan());
    expect(h(x).loan).toBeNull();
    expect(h(x).snack).toBeNull();
    expect(x.finished()).toEqual([x.id]);
  });

  it('FD05: Paid from the notification (no UI) leaves the finished card ready when Home opens', async () => {
    const x = await lastInstallment();
    expect(await payLatestDue(x.d, x.id)).toMatchObject({ finishedLoan: true });
    await act(() => h(x).toggle(x.id, true)); // any reload
    expect(h(x).loan).toBeNull();
    expect(x.finished()).toEqual([x.id]);
  });

  it('FD07: the finished card «پایان» does the same as the dialog confirm', async () => {
    const x = await lastInstallment();
    await act(() => h(x).markPaid(x.row.id));
    await waitFor(() => expect(h(x).loan).not.toBeNull());
    await act(async () => h(x).closeLoan());
    await act(() => h(x).finish(x.id));
    expect(x.finished()).toEqual([]);
    expect(h(x).snack?.message).toBe('یادآور به پایان رسید');
  });

  it('dialog text: title, «n از N قسط», confirm and «بعداً»; back = «بعداً»', async () => {
    const [end, later] = [jest.fn(), jest.fn()];
    await render(<ThemeProvider><LoanFinishedDialog loan={{ id: 1, title: 'وام', total: 12 }} onEnd={end} onLater={later} /></ThemeProvider>);
    expect(screen.getByText(t('loan_done_title'))).toBeTruthy();
    expect(screen.getByText(/وام: ۱۲ از ۱۲ قسط پرداخت شد/)).toBeTruthy();
    await fireEvent.press(screen.getByText('بعداً'));
    await fireEvent.press(screen.getByText('پایان یادآور'));
    expect(later).toHaveBeenCalledTimes(1);
    expect(end).toHaveBeenCalledTimes(1);
  });
});
