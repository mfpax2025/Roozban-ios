import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';
import { Alert } from 'react-native';
import { writeSetting } from '../../src/data/settings';
import { DEFAULT_SETTINGS, type Settings } from '../../src/domain/model/settings';
import { applyDirection, reloadApp } from '../../src/i18n/rtl';
import { setLanguage } from '../../src/i18n/t';
import { ThemeProvider } from '../../src/ui/theme';
import Settings_ from '../../app/settings';

const mockStore: { s: Settings } = { s: { ...DEFAULT_SETTINGS } };
const mockSync = jest.fn(async () => {});
jest.mock('expo-router', () => ({ router: { push: jest.fn(), back: jest.fn() }, useFocusEffect: (f: () => void) => jest.requireActual('react').useEffect(f, []) }));
jest.mock('react-native-svg', () => ({ __esModule: true, default: () => null, Path: () => null }));
jest.mock('react-native-safe-area-context', () => ({ SafeAreaView: jest.requireActual('react-native').View }));
jest.mock('../../src/data/settings', () => ({
  readSettings: () => ({ ...mockStore.s }),
  writeSetting: jest.fn((k: string, v: unknown) => { Object.assign(mockStore.s, { [k]: v }); }),
}));
jest.mock('../../src/notify/runtime', () => ({ appDeps: () => Promise.resolve({ notify: { sync: mockSync } }) }));
jest.mock('../../src/notify/permissions', () => ({
  readStatus: async () => ({ notifications: true, photosSave: false, notificationsBlocked: false }),
  readCamera: async () => true,
  openSettings: jest.fn(),
}));
jest.mock('../../src/i18n/rtl', () => ({ applyDirection: jest.fn(() => true), reloadApp: jest.fn() }));

const show = async () => {
  await render(<ThemeProvider><Settings_ /></ThemeProvider>);
  await screen.findAllByText(/✓/);
};
beforeEach(() => { jest.clearAllMocks(); mockStore.s = { ...DEFAULT_SETTINGS }; setLanguage('fa'); });

describe('settings screen', () => {
  it('version text «نسخه ۱٫۰٫۰» in fa', async () => {
    await show();
    expect(screen.getByText('نسخه ۱٫۰٫۰')).toBeTruthy();
  });

  it('version text "Version 1.0.0" in en', async () => {
    setLanguage('en');
    await show();
    expect(screen.getByText('Version 1.0.0')).toBeTruthy();
  });

  it('theme choice writes theme_mode and syncs', async () => {
    await show();
    await fireEvent.press(screen.getByText('پوسته'));
    await fireEvent.press(screen.getByText('تاریک'));
    expect(writeSetting).toHaveBeenCalledWith('themeMode', 'DARK');
    await waitFor(() => expect(mockSync).toHaveBeenCalled());
    expect(screen.getByText('تاریک')).toBeTruthy();
  });

  it('default snooze writes snooze_minutes and syncs (categories are registered again there)', async () => {
    await show();
    await fireEvent.press(screen.getByText('تعویق پیش‌فرض'));
    await fireEvent.press(screen.getByText('۳۰ دقیقه'));
    expect(writeSetting).toHaveBeenCalledWith('snoozeMinutes', 30);
    await waitFor(() => expect(mockSync).toHaveBeenCalledTimes(1));
  });

  it('day-before master switch, confirm sound and photo storage each write their key and sync', async () => {
    await show();
    await fireEvent(screen.getByLabelText('یادآوری یک روز قبل از سررسید'), 'valueChange', false);
    expect(writeSetting).toHaveBeenCalledWith('preNoticeEnabled', false);
    await fireEvent(screen.getByLabelText('صدای تأیید'), 'valueChange', false);
    expect(writeSetting).toHaveBeenCalledWith('confirmSound', false);
    await fireEvent.press(screen.getByText('محل ذخیرهٔ تصاویر'));
    await fireEvent.press(screen.getByRole('radio', { name: 'گالری گوشی' }));
    expect(writeSetting).toHaveBeenCalledWith('photoStorage', 'GALLERY');
    await waitFor(() => expect(mockSync).toHaveBeenCalledTimes(3));
  });

  it('language change writes the key, sets the direction and shows the reload notice, then reloads', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    await show();
    await fireEvent.press(screen.getByText('زبان'));
    await fireEvent.press(screen.getByText('English'));
    expect(writeSetting).toHaveBeenCalledWith('language', 'en');
    expect(applyDirection).toHaveBeenCalledWith('en');
    expect(alert).toHaveBeenCalled();
    const buttons = alert.mock.calls[0]![2]!;
    buttons[0]!.onPress!();
    expect(reloadApp).toHaveBeenCalled();
  });

  it('«بررسی دوباره دسترسی‌ها» opens the re-check; back returns', async () => {
    await show();
    await fireEvent.press(screen.getByText('بررسی دوباره دسترسی‌ها'));
    expect(router.push).toHaveBeenCalledWith('/onboarding?mode=recheck');
    await fireEvent.press(screen.getByLabelText('بازگشت'));
    expect(router.back).toHaveBeenCalled();
  });
});
