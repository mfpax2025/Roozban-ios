import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import * as Audio from 'expo-audio';
import { Vibration } from 'react-native';
import AlarmScreen from '../../../app/alarm/[id]';
import { finance, payment, reminder } from '../../../test/helpers/builders';
import { at, jd, useCaseDeps as makeDeps } from '../../../test/helpers/useCaseDeps';
import type { Reminder } from '../../domain/model/reminder';
import type { UseCaseDeps } from '../../domain/usecase/ports';
import { completeInstallments, payLatestDue } from '../../domain/usecase/ledger';
import { router } from 'expo-router';
import { t } from '../../i18n/t';
import { ThemeProvider } from '../theme';
import { RING_MS } from './useAlarmLoop';

const mockPlayer = { play: jest.fn(), pause: jest.fn(), loop: false };
let mockDeps: UseCaseDeps;
let mockId = 0;

const mockChime = { play: jest.fn(), seekTo: jest.fn(async () => {}) };
jest.mock('expo-audio', () => ({
  useAudioPlayer: jest.fn(() => mockPlayer), createAudioPlayer: jest.fn(() => mockChime), setAudioModeAsync: jest.fn(async () => {}),
}));
jest.mock('expo-haptics', () => ({
  notificationAsync: jest.fn(async () => {}), impactAsync: jest.fn(async () => {}),
  NotificationFeedbackType: { Success: 'success' }, ImpactFeedbackStyle: { Medium: 'medium' },
}));
jest.mock('expo-router', () => ({
  Stack: { Screen: () => null },
  useLocalSearchParams: () => ({ id: String(mockId) }),
  router: { canGoBack: () => true, dismissTo: jest.fn(), replace: jest.fn() },
}));
jest.mock('../../notify/runtime', () => ({ appDeps: async () => mockDeps }));
jest.mock('../../domain/usecase/ledger', () => ({ payLatestDue: jest.fn(async () => null), completeInstallments: jest.fn(async () => true) }));
jest.mock('../../domain/usecase/reminders', () => ({ dismiss: jest.fn(async () => {}) }));

const vibrate = jest.spyOn(Vibration, 'vibrate').mockImplementation(() => {});
const cancel = jest.spyOn(Vibration, 'cancel').mockImplementation(() => {});

/** Opens the alarm screen for `r` at 1405-08-01 09:00 (Tehran); `rowDue` adds an UNPAID row due that day. */
async function open(r: Partial<Reminder>, rowDue?: string) {
  const { d } = await makeDeps('1405-08-01 09:00');
  mockDeps = d;
  mockId = await d.repos.reminders.save(reminder({ id: 0, title: 'اجاره خانه', time: { hour: 9, minute: 0 }, ...r }));
  if (rowDue) await d.repos.payments.save(payment({ id: 0, reminderId: mockId, dueAt: at(rowDue), dueEpochDay: jd(rowDue.slice(0, 10)), status: 'UNPAID' }));
  jest.useFakeTimers();
  await render(<ThemeProvider><AlarmScreen /></ThemeProvider>);
  await screen.findByText('اجاره خانه');
}

const rent = { finance: finance({ category: 'RENT', amount: 15_000_000 }), recurrence: { kind: 'MONTHLY', dayOfMonth: 1 } } as const;

beforeEach(() => {
  jest.clearAllMocks();
  mockPlayer.loop = false;
});
afterEach(() => jest.useRealTimers());

describe('alarm screen (TECHNICAL-iOS §8)', () => {
  it('rings in a loop (silent switch ignored) with ~1 s vibration and stops after 60 s', async () => {
    await open({ soundEnabled: true });
    expect(Audio.setAudioModeAsync).toHaveBeenCalledWith({ playsInSilentMode: true });
    expect(mockPlayer.play).toHaveBeenCalled();
    expect(mockPlayer.loop).toBe(true);
    expect(vibrate).toHaveBeenCalledWith(1000, true);
    expect(mockPlayer.pause).not.toHaveBeenCalled();
    await act(async () => void jest.advanceTimersByTime(RING_MS));
    expect(mockPlayer.pause).toHaveBeenCalled();
    expect(cancel).toHaveBeenCalled();
  });

  it('silent reminder: vibration only and the «بی‌صدا · فقط لرزش» chip', async () => {
    await open({ soundEnabled: false });
    expect(mockPlayer.play).not.toHaveBeenCalled();
    expect(vibrate).toHaveBeenCalledWith(1000, true);
    expect(screen.getByText('بی‌صدا · فقط لرزش')).toBeTruthy();
    expect(screen.queryByText('پرداخت شد')).toBeNull();
  });

  it('financial with a payable row: «پرداخت شد» stops the loop, then pays (L14)', async () => {
    await open(rent, '1405-08-01 09:00');
    expect(screen.getByText('روزبان · یادآور مالی')).toBeTruthy();
    await fireEvent.press(screen.getByText('پرداخت شد'));
    expect(mockPlayer.pause).toHaveBeenCalled();
    expect(payLatestDue).toHaveBeenCalledWith(mockDeps, mockId);
  });

  it('financial without a payable row: no Paid button (no paying early)', async () => {
    await open(rent, '1405-08-02 09:00');
    expect(screen.queryByText('پرداخت شد')).toBeNull();
    expect(screen.getByText('برای بستن زنگ، دکمه را ۱ ثانیه نگه دارید')).toBeTruthy();
  });

  const finalLoan = { ...rent, finance: finance({ category: 'INSTALLMENT', amount: 1, installmentTotal: 12 }) };
  const lastPaid = () => (payLatestDue as jest.Mock).mockResolvedValueOnce({ paymentId: 1, path: 'ROW', finishedLoan: true });

  it('CF-iOS3: the chime plays only after the alarm loop stopped, with the silent switch respected', async () => {
    await open({ ...rent, soundEnabled: true }, '1405-08-01 09:00');
    (payLatestDue as jest.Mock).mockResolvedValueOnce({ paymentId: 1, path: 'ROW', finishedLoan: false });
    await fireEvent.press(screen.getByText('پرداخت شد'));
    await waitFor(() => expect(mockChime.play).toHaveBeenCalled());
    expect(mockPlayer.pause.mock.invocationCallOrder[0]).toBeLessThan(mockChime.play.mock.invocationCallOrder[0]!);
    expect((Audio.setAudioModeAsync as jest.Mock).mock.calls.map((c) => c[0])).toEqual([{ playsInSilentMode: true }, { playsInSilentMode: false }]);
  });

  it('FD06: final installment → chime, then the dialog; «بعداً» closes the screen without completing', async () => {
    await open(finalLoan, '1405-08-01 09:00');
    lastPaid();
    await fireEvent.press(screen.getByText('پرداخت شد'));
    await screen.findByText(t('loan_done_title'));
    expect(mockChime.play).toHaveBeenCalled();
    expect(router.dismissTo).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByText('بعداً'));
    expect(completeInstallments).not.toHaveBeenCalled();
    await waitFor(() => expect(router.dismissTo).toHaveBeenCalledWith('/'));
  });

  it('FD06: «پایان یادآور» completes the loan, then closes the screen', async () => {
    await open(finalLoan, '1405-08-01 09:00');
    lastPaid();
    await fireEvent.press(screen.getByText('پرداخت شد'));
    await fireEvent.press(await screen.findByText('پایان یادآور'));
    await waitFor(() => expect(router.dismissTo).toHaveBeenCalledWith('/'));
    expect(completeInstallments).toHaveBeenCalledWith(mockDeps, mockId);
  });
});
