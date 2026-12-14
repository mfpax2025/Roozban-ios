import { fireEvent, render, screen } from '@testing-library/react-native';
import { setLanguage, t } from '../../src/i18n/t';
import { appDeps } from '../../src/notify/runtime';
import { ThemeProvider } from '../../src/ui/theme';
import Archive from '../../app/archive/index';
import { NOW_G, fixtureG } from '../fixtures/fixtureG';
import { useCaseDeps as makeDeps } from '../helpers/useCaseDeps';

jest.mock('expo-router', () => {
  const { useEffect } = jest.requireActual('react');
  return { router: { back: jest.fn(), push: jest.fn() }, useFocusEffect: (cb: () => void) => useEffect(cb, [cb]) };
});
jest.mock('react-native-svg', () => ({ __esModule: true, default: () => null, Path: () => null }));
jest.mock('react-native-safe-area-context', () => ({ SafeAreaView: jest.requireActual('react-native').View }));
jest.mock('../../src/notify/runtime', () => ({ appDeps: jest.fn() }));

const open = async () => {
  const { d } = await makeDeps(NOW_G);
  for (const p of fixtureG()) await d.repos.payments.restore(p);
  (appDeps as jest.Mock).mockResolvedValue(d);
  await render(<ThemeProvider><Archive /></ThemeProvider>);
};
beforeEach(() => { setLanguage('fa'); jest.clearAllMocks(); });

describe('Archive «گزارش» tab (boards 200-203)', () => {
  it('fixture G: totals come from the report; the received check is not an expense', async () => {
    await open();
    expect(await screen.findByText('۴۶٬۱۰۰٬۰۰۰')).toBeTruthy(); // 11.9 + 15 + 4.2 + 15 M
    expect(screen.getByText(t('archive_report_count', '۴'))).toBeTruthy();
    expect(screen.getByText(t('archive_report_late', '۱'))).toBeTruthy();
    expect(screen.getByText(/۱۸٬۰۰۰٬۰۰۰ تومان \(۱ چک\)/)).toBeTruthy();
    expect(screen.getByText('۲۶٬۹۰۰٬۰۰۰')).toBeTruthy(); // Aban
    expect(screen.getByText('۱۹٬۲۰۰٬۰۰۰')).toBeTruthy(); // Mehr
  });

  it('a category with no expenses names it in the empty state; «show all» restores the report', async () => {
    await open();
    await fireEvent.press(await screen.findByRole('button', { name: 'هزینه عمومی' }));
    expect(screen.getByText(t('archive_report_empty_title'))).toBeTruthy();
    expect(screen.getByText(t('archive_report_empty_body_category', 'هزینه عمومی', 'مهر ۱۴۰۵', 'آبان ۱۴۰۵'))).toBeTruthy();
    await fireEvent.press(screen.getByText(t('archive_empty_button')));
    expect(screen.getByText('۴۶٬۱۰۰٬۰۰۰')).toBeTruthy();
  });

  it('only received checks: expense total 0, the received line stays', async () => {
    await open();
    await fireEvent.press(await screen.findByRole('button', { name: 'چک' }));
    expect(screen.getByText(t('archive_report_count', '۰'))).toBeTruthy();
    expect(screen.getByText(/۱۸٬۰۰۰٬۰۰۰ تومان/)).toBeTruthy();
  });

  it('range with no rows in English: empty body for all categories', async () => {
    setLanguage('en');
    await open();
    await fireEvent.press(await screen.findByLabelText(t('archive_range_pick_cd')));
    const step = (side: string, cd: string) => screen.getByLabelText(`${t(side)} ${t(cd)}`);
    for (let i = 0; i < 4; i += 1) { await fireEvent.press(step('archive_range_from', 'date_picker_next_month_cd')); await fireEvent.press(step('archive_range_to', 'date_picker_next_month_cd')); }
    await fireEvent.press(screen.getByText(t('time_picker_confirm')));
    expect(screen.getByText('No report for this range')).toBeTruthy();
    expect(screen.getByText('No payments recorded from Bahman 1405 to Esfand 1405.')).toBeTruthy();
  });
});
