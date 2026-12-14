import { fireEvent, render, screen } from '@testing-library/react-native';
import { useLocalSearchParams } from 'expo-router';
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

const open = async (ym: string) => {
  const { d } = await makeDeps(NOW_F);
  await seedFixtureF(d);
  (appDeps as jest.Mock).mockResolvedValue(d);
  (useLocalSearchParams as jest.Mock).mockReturnValue({ ym });
  await render(<ThemeProvider><Summary /></ThemeProvider>);
};
beforeEach(() => { setLanguage('fa'); jest.clearAllMocks(); });

describe('Month summary: totals and received cards on fixture F (v1.1 §6.2)', () => {
  it('Mehr 1405: total, paid, remaining, overdue, carried-over; received checks empty (80)', async () => {
    await open('1405-07');
    expect(await screen.findByText(t('summary_total_title_this', 'مهر ۱۴۰۵'))).toBeTruthy();
    expect(screen.getByText('۵۰٬۳۵۰٬۰۰۰')).toBeTruthy();
    expect(screen.getByText('۳۵٬۳۵۰٬۰۰۰')).toBeTruthy();
    expect(screen.getByText('۳۰٬۵۰۰٬۰۰۰')).toBeTruthy();
    expect(screen.getAllByText('۸٬۵۰۰٬۰۰۰').length).toBeGreaterThan(1); // carried tile + the P5 row
    expect(screen.getAllByText('۱۵٬۰۰۰٬۰۰۰').length).toBeGreaterThan(1); // paid tile + rent
    expect(screen.getByText(t('summary_tile_carried_note', 'مهر'))).toBeTruthy();
    expect(screen.getByText(t('summary_tile_overdue_this_note'))).toBeTruthy();
    expect(screen.getByText(t('summary_received_empty', 'مهر'))).toBeTruthy();
  });

  it('Aban 1405 forecast: carried-over is «—», received check 18,000,000 stays out of the total (84)', async () => {
    await open('1405-07');
    await fireEvent.press(await screen.findByRole('tab', { name: t('summary_tab_next', 'آبان ۱۴۰۵') }));
    expect(screen.getByText(t('summary_total_title_next', 'آبان ۱۴۰۵'))).toBeTruthy();
    expect(screen.getAllByText('۲۷٬۷۰۰٬۰۰۰')).toHaveLength(2); // total + remaining
    expect(screen.getByText(t('summary_dash'))).toBeTruthy();
    expect(screen.getByText(t('summary_tile_carried_unknown', 'مهر'))).toBeTruthy();
    expect(screen.getAllByText('۱۸٬۰۰۰٬۰۰۰')).toHaveLength(2); // the card + its list row
    expect(screen.getByText(t('summary_received_item', 'چک آقای رضایی', t('weekdays_long_3') + ' ۵ آبان'))).toBeTruthy();
  });
});
