import { fireEvent, render, screen } from '@testing-library/react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { setLanguage, t } from '../../src/i18n/t';
import { appDeps } from '../../src/notify/runtime';
import { ThemeProvider } from '../../src/ui/theme';
import Summary from '../../app/summary/[ym]';
import { NOW_F, seedFixtureF } from '../fixtures/fixtureF';
import { useCaseDeps as makeDeps } from '../helpers/useCaseDeps';

jest.mock('expo-router', () => {
  const { useEffect } = jest.requireActual('react');
  return { router: { back: jest.fn(), push: jest.fn() }, useLocalSearchParams: jest.fn(), useFocusEffect: (cb: () => void) => useEffect(cb, [cb]) };
});
jest.mock('react-native-svg', () => ({ __esModule: true, default: () => null, Path: () => null }));
jest.mock('react-native-safe-area-context', () => ({ SafeAreaView: jest.requireActual('react-native').View }));
jest.mock('../../src/notify/runtime', () => ({ appDeps: jest.fn() }));

const open = async (ym: string, seed = true) => {
  const { d } = await makeDeps(NOW_F);
  if (seed) await seedFixtureF(d);
  (appDeps as jest.Mock).mockResolvedValue(d);
  (useLocalSearchParams as jest.Mock).mockReturnValue({ ym });
  await render(<ThemeProvider><Summary /></ThemeProvider>);
};
beforeEach(() => { setLanguage('fa'); jest.clearAllMocks(); });

describe('Month summary screen: segmented switch, category bars, list, empty (boards 80-87)', () => {
  it('Mehr on fixture F: category amounts and the five rows with their statuses (82)', async () => {
    await open('1405-07');
    expect(await screen.findByText(t('summary_title'))).toBeTruthy();
    for (const amount of ['۱۲٬۷۰۰٬۰۰۰', '۲۲٬۰۰۰٬۰۰۰', '۶۵۰٬۰۰۰']) expect(screen.getAllByText(amount).length).toBeGreaterThan(0);
    expect(screen.getByText(t('summary_list_title', 'مهر'))).toBeTruthy();
    for (const label of [
      'اجاره خانه، پرداخت شد، ۱ مهر',
      'قسط وام مسکن، ۷ از ۶۰، ۵ روز تأخیر · سررسید ۲۰ مهر',
      'چک خرید یخچال، ۲ روز تأخیر · سررسید ۲۳ مهر',
      'قبض برق، سررسید امروز، ۱۲:۰۰',
      /^قسط بانک ملت، ۱۲ از ۳۶، .+ ۳۰ مهر$/,
    ]) expect(screen.getByLabelText(label)).toBeTruthy();
  });

  it('month switch: «ماه بعد» shows Aban rows and amounts', async () => {
    await open('1405-07');
    const next = await screen.findByRole('tab', { name: t('summary_tab_next', 'آبان ۱۴۰۵') });
    expect(screen.getByRole('tab', { name: t('summary_tab_this', 'مهر ۱۴۰۵') })).toBeSelected();
    await fireEvent.press(next);
    expect(next).toBeSelected();
    expect(screen.getByText(t('summary_list_title', 'آبان'))).toBeTruthy();
    expect(screen.getByLabelText(/قسط وام مسکن، ۸ از ۶۰/)).toBeTruthy();
    expect(screen.getAllByText('۱۲٬۷۰۰٬۰۰۰').length).toBeGreaterThan(0);
  });

  it('opened from the forecast page (1405-08) the next month is selected', async () => {
    await open('1405-08');
    expect(await screen.findByRole('tab', { name: t('summary_tab_next', 'آبان ۱۴۰۵') })).toBeSelected();
  });

  it('empty month: title, body and the add button open the editor (86); the switch stays', async () => {
    await open('1405-07', false);
    expect(await screen.findByText(t('summary_empty_title', 'مهر'))).toBeTruthy();
    expect(screen.getByText(t('summary_empty_body'))).toBeTruthy();
    expect(screen.getByRole('tab', { name: t('summary_tab_next', 'آبان ۱۴۰۵') })).toBeTruthy();
    await fireEvent.press(screen.getByText(t('summary_empty_cta')));
    expect(router.push).toHaveBeenCalledWith('/editor/new');
  });

  it('English: titles come from the English strings', async () => {
    setLanguage('en');
    await open('1405-07');
    expect(await screen.findByText(t('summary_title'))).toBeTruthy();
    expect(screen.getByText(t('summary_category_title'))).toBeTruthy();
  });
});
