import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { writeSetting } from '../../src/data/settings';
import { setLanguage } from '../../src/i18n/t';
import { readStatus, request } from '../../src/notify/permissions';
import { ThemeProvider } from '../../src/ui/theme';
import Onboarding from '../../app/onboarding';

jest.mock('expo-router', () => ({ router: { replace: jest.fn(), back: jest.fn() }, useLocalSearchParams: jest.fn() }));
jest.mock('react-native-svg', () => ({ __esModule: true, default: () => null, Path: () => null }));
jest.mock('react-native-safe-area-context', () => ({ SafeAreaView: jest.requireActual('react-native').View }));
jest.mock('../../src/notify/permissions', () => ({ readStatus: jest.fn(), request: jest.fn(), openSettings: jest.fn() }));
jest.mock('../../src/data/settings', () => ({ readSettings: () => ({ photoStorage: 'GALLERY' }), writeSetting: jest.fn() }));

const status = (n: boolean, p: boolean, blocked = false) => ({ notifications: n, photosSave: p, notificationsBlocked: blocked });
const show = async (mode?: string) => {
  (useLocalSearchParams as jest.Mock).mockReturnValue({ mode });
  return await render(<ThemeProvider><Onboarding /></ThemeProvider>);
};
beforeEach(() => { jest.clearAllMocks(); setLanguage('fa'); });

describe('onboarding screen', () => {
  it('OI02/OI03: counter «مرحلهٔ ۱ از ۲»; a denial moves to step 2, «بعداً» finishes and marks done', async () => {
    (readStatus as jest.Mock).mockResolvedValue(status(false, false));
    await show();
    expect(await screen.findByText('مرحلهٔ ۱ از ۲')).toBeTruthy();
    fireEvent.press(screen.getByText('اجازه دادن'));
    expect(await screen.findByText('مرحلهٔ ۲ از ۲')).toBeTruthy();
    expect(request).toHaveBeenCalledWith('NOTIFICATIONS');
    fireEvent.press(screen.getByText('بعداً'));
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/'));
    expect(writeSetting).toHaveBeenCalledWith('onboardingDone', true);
    expect(writeSetting).toHaveBeenCalledWith('lastSeenVersion', expect.any(String)); // fresh install: What's new not shown
  });

  it('permanently denied notifications offer «باز کردن تنظیمات»', async () => {
    (readStatus as jest.Mock).mockResolvedValue(status(false, true, true));
    await show();
    expect(await screen.findByText('باز کردن تنظیمات')).toBeTruthy();
  });

  it('OI04: everything granted completes at once', async () => {
    (readStatus as jest.Mock).mockResolvedValue(status(true, true));
    await show();
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/'));
    expect(writeSetting).toHaveBeenCalledWith('onboardingDone', true);
  });

  it('OI05/OI06: re-check with nothing missing shows the dialog and never writes onboarding_done', async () => {
    (readStatus as jest.Mock).mockResolvedValue(status(true, true));
    await show('recheck');
    expect(await screen.findByText('همه دسترسی‌ها فعال است')).toBeTruthy();
    fireEvent.press(screen.getByText('باشه'));
    expect(router.back).toHaveBeenCalled();
    expect(writeSetting).not.toHaveBeenCalled();
  });

  it('OI06: re-check finishing the last step returns to Settings without writing onboarding_done', async () => {
    (readStatus as jest.Mock).mockResolvedValue(status(false, true));
    await show('recheck');
    fireEvent.press(await screen.findByText('بعداً'));
    await waitFor(() => expect(router.back).toHaveBeenCalled());
    expect(writeSetting).not.toHaveBeenCalled();
  });
});
