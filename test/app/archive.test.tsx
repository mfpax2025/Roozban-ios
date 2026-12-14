import { fireEvent, render, screen } from '@testing-library/react-native';
import { Share } from 'react-native';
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

const open = async (rows = fixtureG()) => {
  const { d } = await makeDeps(NOW_G);
  for (const p of rows) await d.repos.payments.restore(p);
  (appDeps as jest.Mock).mockResolvedValue(d);
  await render(<ThemeProvider><Archive /></ThemeProvider>);
  return d;
};
beforeEach(() => { setLanguage('fa'); jest.clearAllMocks(); });

describe('Archive: range, chips, tabs (boards 200-207, header part)', () => {
  it('fixture G: default range, share text from the domain, tab switch', async () => {
    await open();
    expect(await screen.findByText(t('archive_range_value', 'مهر ۱۴۰۵', 'آبان ۱۴۰۵'))).toBeTruthy();
    const spy = jest.spyOn(Share, 'share').mockResolvedValue({ action: 'sharedAction', activityType: undefined });
    await fireEvent.press(screen.getByText(t('archive_share_action')));
    expect(spy.mock.calls[0]![0]!.message).toContain(t('report_total', '۴۶٬۱۰۰٬۰۰۰', '۴', '۱')); // numbers: the report only
    const payments = screen.getByRole('tab', { name: t('archive_tab_payments') });
    await fireEvent.press(payments);
    expect(payments).toBeSelected();
  });

  it('category chips toggle, «همه» clears; share is disabled when the filter finds nothing', async () => {
    await open();
    const chip = (name: string) => screen.getByRole('button', { name });
    await fireEvent.press(chip('هزینه عمومی'));
    expect(chip('هزینه عمومی')).toBeSelected();
    expect(chip(t('archive_chip_all'))).not.toBeSelected();
    expect(screen.getByRole('button', { name: t('archive_share_action') })).toBeDisabled();
    await fireEvent.press(chip(t('archive_chip_all')));
    expect(chip(t('archive_chip_all'))).toBeSelected();
    expect(screen.getByRole('button', { name: t('archive_share_action') })).toBeEnabled();
  });

  it('range dialog narrows the range; confirm is off while from is after to', async () => {
    await open();
    await fireEvent.press(await screen.findByLabelText(t('archive_range_pick_cd')));
    const from = (cd: string) => screen.getByLabelText(`${t('archive_range_from')} ${t(cd)}`);
    await fireEvent.press(from('date_picker_next_month_cd'));
    await fireEvent.press(from('date_picker_next_month_cd'));
    expect(screen.getByRole('button', { name: t('time_picker_confirm') })).toBeDisabled();
    await fireEvent.press(from('date_picker_prev_month_cd'));
    await fireEvent.press(screen.getByText(t('time_picker_confirm')));
    expect(screen.getByText(t('archive_range_value', 'آبان ۱۴۰۵', 'آبان ۱۴۰۵'))).toBeTruthy();
  });

  it('English layout strings', async () => {
    setLanguage('en');
    await open();
    expect(await screen.findByText('Payment archive')).toBeTruthy();
    expect(screen.getByText('From Mehr 1405 to Aban 1405')).toBeTruthy();
  });
});
