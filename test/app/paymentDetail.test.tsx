import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';
import { Alert } from 'react-native';
import { attachPhotos } from '../../src/domain/photos/ownership';
import { setLanguage, t } from '../../src/i18n/t';
import { appDeps } from '../../src/notify/runtime';
import { ThemeProvider } from '../../src/ui/theme';
import PaymentDetail from '../../app/archive/payment/[id]';
import { NOW_G, fixtureG } from '../fixtures/fixtureG';
import { payment, reminder } from '../helpers/builders';
import { useCaseDeps as makeDeps } from '../helpers/useCaseDeps';

let mockId = '2';
jest.mock('expo-router', () => ({ router: { back: jest.fn(), push: jest.fn() }, useLocalSearchParams: () => ({ id: mockId }) }));
jest.mock('react-native-svg', () => ({ __esModule: true, default: () => null, Path: () => null }));
jest.mock('react-native-safe-area-context', () => ({ SafeAreaView: jest.requireActual('react-native').View }));
jest.mock('../../src/notify/runtime', () => ({ appDeps: jest.fn() }));

/** Fixture G; G1 (id 1) has one receipt, G2 (id 2, «اجاره خانه») two (RX01–RX03); `gone` reminders are not restored. */
const open = async (id: string, gone: number[] = [], extra: Parameters<typeof payment>[0] = {}) => {
  mockId = id;
  const { d } = await makeDeps(NOW_G);
  for (const p of fixtureG()) {
    await d.repos.payments.restore(p.id === 4 ? { ...p, ...extra } : p);
    if (!gone.includes(p.reminderId)) await d.repos.reminders.restore(reminder({ id: p.reminderId, title: p.title, finance: null }));
  }
  await attachPhotos(d.repos.attachments, { type: 'PAYMENT', id: 1 }, [{ storage: 'INTERNAL', location: 'r0.jpg', width: 1, height: 1, sizeBytes: 1 }], 1);
  const rx = (location: string) => ({ storage: 'INTERNAL' as const, location, width: 1, height: 1, sizeBytes: 1 });
  await attachPhotos(d.repos.attachments, { type: 'PAYMENT', id: 2 }, [rx('g2a.jpg'), rx('g2b.jpg')], 1);
  (appDeps as jest.Mock).mockResolvedValue(d);
  await render(<ThemeProvider><PaymentDetail /></ThemeProvider>);
  await screen.findByText(t('payment_detail_fact_due'));
  return d;
};
beforeEach(() => { setLanguage('fa'); jest.clearAllMocks(); });

describe('Payment detail (boards 134-137)', () => {
  it('shows facts from the snapshot even when the reminder is gone (rent: due, paid, on time, category)', async () => {
    await open('2', [101]);
    expect(screen.getByText('۱۵٬۰۰۰٬۰۰۰', { exact: false })).toBeTruthy();
    expect(screen.getByText(t('payment_detail_on_time'))).toBeTruthy();
    expect(screen.getByText(t('payment_detail_category_value', t('fin_category_rent'), t('frequency_monthly')), { exact: false })).toBeTruthy();
  });

  it('installment: number, bank and late status from the row', async () => {
    await open('4', [], { bank: 'بانک ملت', dueEpochDay: fixtureG()[3]!.dueEpochDay - 1 });
    expect(screen.getByText(t('archive_installment_sub', '۱۲', '۳۶'))).toBeTruthy();
    expect(screen.getByText('بانک ملت')).toBeTruthy();
    expect(screen.getByText(t('fin_days_late', '۱'))).toBeTruthy();
  });

  it('RX02/RX10: the receipt added from the archive is visible as one thumbnail', async () => {
    await open('1');
    expect(screen.getByText(t('photos_count', '۱', '۱۰'))).toBeTruthy();
    expect(screen.getAllByRole('imagebutton')).toHaveLength(1);
  });

  it('RX02/RX03: two receipts; tapping the first opens the viewer at «۱ از ۲»', async () => {
    await open('2');
    const thumbs = screen.getAllByRole('imagebutton');
    expect(thumbs).toHaveLength(2);
    await fireEvent.press(thumbs[0]!);
    expect(await screen.findByText(t('photo_viewer_position', '۱', '۲'))).toBeTruthy();
  });

  it('UM01: nothing at the bottom; the top-bar ⋮ holds the unmark item', async () => {
    await open('1');
    expect(screen.queryByText(t('archive_unmark_action'))).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: t('payment_detail_more_cd') }));
    expect(screen.getByText(t('archive_unmark_action'))).toBeTruthy();
  });

  it('UM02/UM03: cancel keeps it open; confirm unmarks once and closes', async () => {
    const d = await open('1');
    const alert = jest.spyOn(Alert, 'alert').mockImplementation();
    await fireEvent.press(screen.getByRole('button', { name: t('payment_detail_more_cd') }));
    await fireEvent.press(screen.getByText(t('archive_unmark_action')));
    expect(alert.mock.calls[0]!.slice(0, 2)).toEqual([t('unmark_confirm_title'), t('unmark_confirm_text')]);
    expect((await d.repos.payments.get(1))!.status).toBe('PAID');
    expect(router.back).not.toHaveBeenCalled();
    await alert.mock.calls[0]![2]!.find((b) => b.text === t('unmark_confirm_ok'))!.onPress!();
    await waitFor(() => expect(router.back).toHaveBeenCalledTimes(1));
    expect((await d.repos.payments.get(1))!.status).toBe('UNPAID');
  });

  it('UM04: reminder gone → no ⋮ menu', async () => {
    await open('1', [100]);
    expect(screen.queryByRole('button', { name: t('payment_detail_more_cd') })).toBeNull();
  });

  it('English: title and labels', async () => {
    setLanguage('en');
    await open('2');
    expect(screen.getByText('Payment details')).toBeTruthy();
    expect(screen.getByText('On time')).toBeTruthy();
  });
});
