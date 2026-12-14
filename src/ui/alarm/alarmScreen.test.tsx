import { act, fireEvent, render, screen } from '@testing-library/react-native';
import * as Audio from 'expo-audio';
import { Vibration } from 'react-native';
import AlarmScreen from '../../../app/alarm/[id]';
import { finance, payment, reminder } from '../../../test/helpers/builders';
import { at, jd, useCaseDeps as makeDeps } from '../../../test/helpers/useCaseDeps';
import type { Reminder } from '../../domain/model/reminder';
import type { UseCaseDeps } from '../../domain/usecase/ports';
import { payLatestDue } from '../../domain/usecase/ledger';
import { ThemeProvider } from '../theme';
import { RING_MS } from './useAlarmLoop';

const mockPlayer = { play: jest.fn(), pause: jest.fn(), loop: false };
let mockDeps: UseCaseDeps;
let mockId = 0;

jest.mock('expo-audio', () => ({ useAudioPlayer: jest.fn(() => mockPlayer), setAudioModeAsync: jest.fn(async () => {}) }));
jest.mock('expo-router', () => ({
  Stack: { Screen: () => null },
  useLocalSearchParams: () => ({ id: String(mockId) }),
  router: { canGoBack: () => true, dismissTo: jest.fn(), replace: jest.fn() },
}));
jest.mock('../../notify/runtime', () => ({ appDeps: async () => mockDeps }));
jest.mock('../../domain/usecase/ledger', () => ({ payLatestDue: jest.fn(async () => null) }));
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
});
