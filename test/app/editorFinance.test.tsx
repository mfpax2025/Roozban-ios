import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';
import { Alert } from 'react-native';
import type { Settings } from '../../src/domain/model/settings';
import { saveReminder } from '../../src/domain/usecase/reminders';
import { setLanguage } from '../../src/i18n/t';
import { appDeps } from '../../src/notify/runtime';
import { EditorScreen } from '../../src/ui/editor/EditorScreen';
import { ThemeProvider } from '../../src/ui/theme';
import { finance, payment, reminder } from '../helpers/builders';
import { useCaseDeps as makeDeps } from '../helpers/useCaseDeps';

jest.mock('expo-router', () => ({ router: { back: jest.fn(), push: jest.fn() } }));
jest.mock('react-native-svg', () => ({ __esModule: true, default: () => null, Path: () => null }));
jest.mock('react-native-safe-area-context', () => ({ SafeAreaView: jest.requireActual('react-native').View }));
jest.mock('../../src/notify/runtime', () => ({ appDeps: jest.fn() }));
beforeEach(() => { setLanguage('fa'); jest.clearAllMocks(); });

const RENT = reminder({ id: 0, title: 'اجاره خانه', recurrence: { kind: 'MONTHLY', dayOfMonth: 1 }, time: { hour: 9, minute: 0 }, finance: finance({ category: 'RENT', amount: 15_000_000 }) });

/** `saved`: a reminder stored first and opened for editing. */
const open = async (saved: typeof RENT | null = null, settings: Partial<Settings> = {}) => {
  const { d } = await makeDeps('1405-08-11 10:00', undefined, settings);
  const r = saved ? await saveReminder(d, saved) : null;
  const id = r?.ok ? r.id : null;
  (appDeps as jest.Mock).mockResolvedValue(d);
  await render(<ThemeProvider><EditorScreen id={id} /></ThemeProvider>);
  await screen.findByText(id === null ? 'یادآور جدید' : 'ویرایش یادآور');
  return { d, id: id ?? 0 };
};
const finOn = () => fireEvent(screen.getByLabelText('یادآور مالی'), 'valueChange', true);

describe('Editor financial section (boards 60–69, 160–167)', () => {
  it('installment: empty fields with placeholders, live grouping + words, next installment (164, 166)', async () => {
    const { d } = await open();
    expect(screen.queryByText('دسته')).toBeNull();
    await finOn();
    expect(screen.getByText('دسته')).toBeTruthy();
    const total = screen.getByLabelText('تعداد کل اقساط — اختیاری');
    const paid = screen.getByLabelText('اقساط پرداخت‌شده تا امروز — اختیاری');
    expect([total.props.value, total.props.placeholder, paid.props.value, paid.props.placeholder]).toEqual(['', 'مثلاً ۳۶', '', 'مثلاً ۱۱']);
    expect(total.props.selectTextOnFocus).toBe(true);
    expect(screen.getByText('اگر خالی بماند، «قسط n از کل» نشان داده نمی‌شود')).toBeTruthy();
    await fireEvent.changeText(screen.getByLabelText('مبلغ'), '۴۲۰۰۰۰۰');
    expect(screen.getByLabelText('مبلغ').props.value).toBe('۴٬۲۰۰٬۰۰۰');
    expect(screen.getByText('۴ میلیون و ۲۰۰ هزار تومان')).toBeTruthy();
    await fireEvent.changeText(total, '36');
    await fireEvent.changeText(paid, '۱۱');
    expect(screen.getByText('قسط بعدی: ۱۲ از ۳۶')).toBeTruthy();
    await fireEvent.changeText(screen.getByLabelText('بانک یا وام‌دهنده'), 'بانک ملت');
    await fireEvent.changeText(screen.getByPlaceholderText('مثلاً اجاره خانه'), 'قسط بانک ملت');
    await fireEvent.press(screen.getByText('ماهانه'));
    await fireEvent.press(screen.getByText('ذخیره'));
    await waitFor(() => expect(router.back).toHaveBeenCalled());
    const [r] = await d.repos.reminders.all();
    expect(r!.finance).toEqual(finance({ category: 'INSTALLMENT', amount: 4_200_000, bank: 'بانک ملت', installmentTotal: 36, installmentsPaidBefore: 11 }));
  });

  it('check with errors (board 68): empty amount, 15-digit Sayad ID; grouped Sayad and counter', async () => {
    const { d } = await open();
    await finOn();
    await fireEvent.press(screen.getByText('چک'));
    expect(screen.getByText('نوع چک')).toBeTruthy();
    expect(screen.getByText('در وجه (گیرنده)')).toBeTruthy();
    await fireEvent.changeText(screen.getByLabelText('شناسهٔ صیادی'), '123456789012345');
    expect(screen.getByLabelText('شناسهٔ صیادی').props.value).toBe('۱۲۳۴ ۵۶۷۸ ۹۰۱۲ ۳۴۵');
    expect(screen.getByText('۱۵/۱۶')).toBeTruthy();
    await fireEvent.changeText(screen.getByPlaceholderText('مثلاً اجاره خانه'), 'چک');
    await fireEvent.press(screen.getByText('ذخیره'));
    expect(await screen.findByText('مبلغ را وارد کنید')).toBeTruthy();
    expect(screen.getByText('شناسهٔ صیادی باید ۱۶ رقم باشد')).toBeTruthy();
    expect(await d.repos.reminders.all()).toHaveLength(0);
    await fireEvent.press(screen.getByText('دریافتی'));
    expect(screen.getByText('از طرف (پرداخت‌کننده)')).toBeTruthy();
  });

  it('day-before line: on, off (dimmed text), daily; financial Once uses «تاریخ سررسید» (160–163, 66)', async () => {
    await open(RENT);
    expect(screen.getByText('شنبه ۳۰ آبان، ۰۹:۰۰')).toBeTruthy();
    const sw = screen.getByLabelText('یادآوری پیش از سررسید');
    expect([sw.props.value, sw.props.disabled]).toEqual([true, false]);
    await fireEvent(sw, 'valueChange', false);
    expect(screen.getByText('خاموش — شنبه ۳۰ آبان، ۰۹:۰۰')).toBeTruthy();
    await fireEvent.press(screen.getByText('روزانه'));
    expect(screen.getByText('ندارد — یادآور روزانه')).toBeTruthy();
    expect(screen.getByLabelText('یادآوری پیش از سررسید').props.disabled).toBe(true);
    await fireEvent.press(screen.getByText('یک‌بار'));
    expect(screen.getByText('تاریخ سررسید')).toBeTruthy();
    expect(screen.getByText('ندارد — کمتر از یک روز تا سررسید')).toBeTruthy();
  });

  it('day-before line: master switch off in Settings', async () => {
    await open(RENT, { preNoticeEnabled: false });
    expect(screen.getByText('در تنظیمات خاموش است')).toBeTruthy();
  });

  it('L12: switching off with an UNPAID row asks; confirm + save deletes UNPAID rows, keeps PAID', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    const { d } = await makeDeps('1405-08-11 10:00');
    const r = await saveReminder(d, RENT);
    const id = r.ok ? r.id : 0;
    await d.repos.payments.save(payment({ id: 0, reminderId: id, status: 'UNPAID', dueEpochDay: 1 }));
    await d.repos.payments.save(payment({ id: 0, reminderId: id, status: 'PAID', paidAt: 5, dueEpochDay: 2 }));
    (appDeps as jest.Mock).mockResolvedValue(d);
    await render(<ThemeProvider><EditorScreen id={id} /></ThemeProvider>);
    await screen.findByText('ویرایش یادآور');
    await fireEvent(screen.getByLabelText('یادآور مالی'), 'valueChange', false);
    expect(alert.mock.calls[0]!.slice(0, 2)).toEqual(['یادآور مالی خاموش شود؟', 'پرداخت‌های پرداخت‌نشدهٔ این یادآور حذف می‌شوند. پرداخت‌های انجام‌شده در بایگانی می‌مانند.']);
    expect(screen.getByText('دسته')).toBeTruthy();
    await act(async () => alert.mock.calls[0]![2]!.find((b) => b.text === 'تأیید')!.onPress!());
    await waitFor(() => expect(screen.queryByText('دسته')).toBeNull());
    await fireEvent.press(screen.getByText('ذخیره'));
    await waitFor(() => expect(router.back).toHaveBeenCalled());
    expect((await d.repos.payments.forReminder(id)).map((p) => p.status)).toEqual(['PAID']);
  });

  it('no dialog without UNPAID rows; English labels', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    setLanguage('en');
    const { d } = await makeDeps('1405-08-11 10:00');
    (appDeps as jest.Mock).mockResolvedValue(d);
    await render(<ThemeProvider><EditorScreen id={null} /></ThemeProvider>);
    await screen.findByText('New reminder');
    await fireEvent(await screen.findByLabelText('Financial reminder'), 'valueChange', true);
    expect(screen.getByText('Toman')).toBeTruthy();
    await fireEvent.changeText(screen.getByLabelText('Amount'), '1500');
    expect(screen.getByLabelText('Amount').props.value).toBe('1,500');
    expect(screen.getByText('1 thousand 500 Toman')).toBeTruthy();
    await fireEvent(screen.getByLabelText('Financial reminder'), 'valueChange', false);
    expect(alert).not.toHaveBeenCalled();
    expect(screen.queryByText('Category')).toBeNull();
  });
});
