import { fireEvent, render, screen } from '@testing-library/react-native';
import { router } from 'expo-router';
import { Alert } from 'react-native';
import { setLanguage, t } from '../../src/i18n/t';
import { appDeps } from '../../src/notify/runtime';
import { ThemeProvider } from '../../src/ui/theme';
import Archive from '../../app/archive/index';
import { NOW_G, fixtureG } from '../fixtures/fixtureG';
import { reminder } from '../helpers/builders';
import { useCaseDeps as makeDeps } from '../helpers/useCaseDeps';

jest.mock('expo-router', () => {
  const { useEffect } = jest.requireActual('react');
  return { router: { back: jest.fn(), push: jest.fn() }, useFocusEffect: (cb: () => void) => useEffect(cb, [cb]) };
});
jest.mock('react-native-svg', () => ({ __esModule: true, default: () => null, Path: () => null }));
jest.mock('react-native-safe-area-context', () => ({ SafeAreaView: jest.requireActual('react-native').View }));
jest.mock('../../src/notify/runtime', () => ({ appDeps: jest.fn() }));

/** Fixture G; reminders 100-104 exist except those in `gone`. G2 «اجاره خانه» (id 2) has two receipts. */
const open = async (gone: number[] = []) => {
  const { d } = await makeDeps(NOW_G);
  for (const p of fixtureG()) {
    await d.repos.payments.restore(p);
    if (!gone.includes(p.reminderId)) await d.repos.reminders.restore(reminder({ id: p.reminderId, title: p.title, finance: null }));
  }
  for (const position of [0, 1]) {
    await d.repos.attachments.save({ id: 0, ownerType: 'PAYMENT', ownerId: 2, storage: 'INTERNAL', location: `r${position}.jpg`, width: 1, height: 1, sizeBytes: 1, position, createdAt: 1 });
  }
  (appDeps as jest.Mock).mockResolvedValue(d);
  await render(<ThemeProvider><Archive /></ThemeProvider>);
  await fireEvent.press(await screen.findByRole('tab', { name: t('archive_tab_payments') }));
  return d;
};
beforeEach(() => { setLanguage('fa'); jest.clearAllMocks(); });

describe('Archive «پرداخت‌ها» tab (boards 204-211)', () => {
  it('month groups with totals, rows with late badge, «وصول» wording and 📎 count', async () => {
    await open();
    expect(screen.getByText(/آبان ۱۴۰۵ · ۲۶٬۹۰۰٬۰۰۰ تومان/)).toBeTruthy();
    expect(screen.getByText(/مهر ۱۴۰۵ · ۱۹٬۲۰۰٬۰۰۰ تومان/)).toBeTruthy();
    expect(screen.getByText(t('fin_days_late', '۱'))).toBeTruthy();
    expect(screen.getByText(t('archive_received'))).toBeTruthy();
    expect(screen.getByText(t('archive_row_dates_received', '۵ آبان', '۵ آبان'))).toBeTruthy();
    expect(screen.getByText(t('archive_installment_sub', '۳', '۱۰'))).toBeTruthy();
    expect(screen.getByLabelText(t('attachment_count_cd', '۲'))).toBeTruthy();
  });

  it('RX01/RX05: a row tap opens the detail with the payment id (2 for «اجاره خانه» of Aban), not a key', async () => {
    await open();
    await fireEvent.press(screen.getAllByRole('button', { name: 'اجاره خانه' })[0]!);
    expect(router.push).toHaveBeenCalledWith('/archive/payment/2');
  });

  it('RX04: ⋮ → «جزئیات پرداخت» opens the same detail', async () => {
    await open();
    await fireEvent.press(screen.getByRole('button', { name: `${t('payment_detail_more_cd')} قسط وام رسالت` }));
    await fireEvent.press(screen.getByText(t('payment_detail_title')));
    expect(router.push).toHaveBeenCalledWith('/archive/payment/1');
  });

  it('UM05: ⋮ → «علامت پرداخت‌نشده» asks first; cancel changes nothing; confirm unmarks and shows the snackbar', async () => {
    const d = await open();
    const alert = jest.spyOn(Alert, 'alert').mockImplementation();
    await fireEvent.press(screen.getByRole('button', { name: `${t('payment_detail_more_cd')} قسط وام رسالت` }));
    await fireEvent.press(screen.getByText(t('archive_unmark_action')));
    expect(alert.mock.calls[0]!.slice(0, 2)).toEqual([t('unmark_confirm_title'), t('unmark_confirm_text')]);
    expect((await d.repos.payments.get(1))!.status).toBe('PAID'); // nothing before the confirmation
    const buttons = alert.mock.calls[0]![2]!;
    expect(buttons.find((b) => b.style === 'cancel')).toBeTruthy(); // cancel: the dialog just closes
    expect((await d.repos.payments.get(1))!.status).toBe('PAID');
    await buttons.find((b) => b.text === t('unmark_confirm_ok'))!.onPress!();
    expect(await screen.findByText(t('unmark_done'))).toBeTruthy();
    expect((await d.repos.payments.get(1))!.status).toBe('UNPAID');
    expect(screen.queryByRole('button', { name: 'قسط وام رسالت' })).toBeNull();
  });

  it('RX deleted reminder: no unmark in the menu, the row says so', async () => {
    await open([100]);
    expect(screen.getByText(t('archive_row_note_deleted'))).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: `${t('payment_detail_more_cd')} قسط وام رسالت` }));
    expect(screen.getByText(t('payment_detail_title'))).toBeTruthy();
    expect(screen.queryByText(t('archive_unmark_action'))).toBeNull();
  });

  it('empty range: payments empty state', async () => {
    await open();
    await fireEvent.press(screen.getByRole('button', { name: 'هزینه عمومی' }));
    expect(screen.getByText(t('archive_empty_title'))).toBeTruthy();
  });
});
