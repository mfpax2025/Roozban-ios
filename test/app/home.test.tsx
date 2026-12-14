import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { useLocalSearchParams } from 'expo-router';
import { setLanguage } from '../../src/i18n/t';
import { appDeps } from '../../src/notify/runtime';
import { ThemeProvider } from '../../src/ui/theme';
import Home from '../../app/index';
import { NOW_F, seedFixtureF } from '../fixtures/fixtureF';
import { at, useCaseDeps as makeDeps } from '../helpers/useCaseDeps';

jest.mock('expo-router', () => {
  const { useEffect } = jest.requireActual('react');
  return {
    Redirect: () => null, router: { push: jest.fn(), setParams: jest.fn() }, useLocalSearchParams: jest.fn(),
    useFocusEffect: (cb: () => void) => useEffect(cb, [cb]),
  };
});
jest.mock('react-native-svg', () => ({ __esModule: true, default: () => null, Path: () => null }));
jest.mock('react-native-safe-area-context', () => ({ SafeAreaView: jest.requireActual('react-native').View }));
jest.mock('../../src/notify/runtime', () => ({ appDeps: jest.fn(), activate: jest.fn(async () => {}) }));
jest.mock('../../src/notify/debug', () => ({ addDebugReminder: jest.fn() }));
jest.mock('../../src/data/settings', () => ({ readSettings: () => ({ onboardingDone: true }) }));

const show = async (params = {}) => {
  (useLocalSearchParams as jest.Mock).mockReturnValue(params);
  return await render(<ThemeProvider><Home /></ThemeProvider>);
};
beforeEach(() => setLanguage('fa'));

describe('Home screen (boards 10, 50–55)', () => {
  it('fixture F: header, section order, late badges, Paid → snackbar → undo', async () => {
    const { d } = await makeDeps(NOW_F);
    await seedFixtureF(d);
    (appDeps as jest.Mock).mockResolvedValue(d);
    await show();
    expect(await screen.findByText('شنبه ۲۵ مهر ۱۴۰۵')).toBeTruthy();
    const heads = ['معوق', 'امروز', 'پیش‌رو'].map((h) => screen.getByText(h));
    expect(heads).toHaveLength(3);
    expect(screen.queryByText('غیرفعال')).toBeNull();
    for (const late of ['۳۶ روز تأخیر', '۵ روز تأخیر', '۲ روز تأخیر']) expect(screen.getByText(late)).toBeTruthy();
    expect(screen.getByText('قبض برق')).toBeTruthy();
    expect(screen.getAllByText('پرداخت شد')).toHaveLength(4); // P4, P5, P6, R5 due today

    fireEvent.press(screen.getAllByText('پرداخت شد')[2]!); // P6 (LV2)
    expect(await screen.findByText('پرداخت ثبت شد')).toBeTruthy();
    await waitFor(() => expect(screen.queryByText('۲ روز تأخیر')).toBeNull());
    fireEvent.press(screen.getByText('بازگردانی'));
    expect(await screen.findByText('۲ روز تأخیر')).toBeTruthy();
  });

  it('empty state when there are no reminders', async () => {
    const { d } = await makeDeps(NOW_F);
    (appDeps as jest.Mock).mockResolvedValue(d);
    await show();
    expect(await screen.findByText('هنوز یادآوری نساخته‌اید')).toBeTruthy();
  });

  it('?snoozedUntil shows the «تعویق تا» snackbar (BACKLOG iOS-12)', async () => {
    const { d } = await makeDeps(NOW_F);
    (appDeps as jest.Mock).mockResolvedValue(d);
    await show({ snoozedUntil: String(at('1405-07-25 10:10')) });
    expect(await screen.findByText('تعویق تا ساعت ۱۰:۱۰')).toBeTruthy();
  });

  it('English: LTR strings', async () => {
    setLanguage('en');
    const { d } = await makeDeps(NOW_F);
    await seedFixtureF(d);
    (appDeps as jest.Mock).mockResolvedValue(d);
    await show();
    expect(await screen.findByText('Overdue')).toBeTruthy();
    expect(screen.getByText('Upcoming')).toBeTruthy();
  });
});
