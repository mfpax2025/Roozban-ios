import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';
import { Alert } from 'react-native';
import { EditorScreen } from '../../src/ui/editor/EditorScreen';
import { takeDeleted } from '../../src/ui/editor/pendingDelete';
import { saveReminder } from '../../src/domain/usecase/reminders';
import { setLanguage } from '../../src/i18n/t';
import { appDeps } from '../../src/notify/runtime';
import { ThemeProvider } from '../../src/ui/theme';
import { reminder } from '../helpers/builders';
import { jd, show, useCaseDeps as makeDeps } from '../helpers/useCaseDeps';

jest.mock('expo-router', () => ({ router: { back: jest.fn(), push: jest.fn() } }));
jest.mock('react-native-svg', () => ({ __esModule: true, default: () => null, Path: () => null }));
jest.mock('react-native-safe-area-context', () => ({ SafeAreaView: jest.requireActual('react-native').View }));
jest.mock('../../src/notify/runtime', () => ({ appDeps: jest.fn() }));
beforeEach(() => { setLanguage('fa'); jest.clearAllMocks(); });

const open = async (id: number | null, now = '1405-08-11 10:00') => {
  const { d } = await makeDeps(now);
  (appDeps as jest.Mock).mockResolvedValue(d);
  await render(<ThemeProvider><EditorScreen id={id} /></ThemeProvider>);
  return d;
};

describe('Editor screen (boards 20–33, 220–227)', () => {
  it('new: empty title error on save (board 32), nothing saved, no navigation', async () => {
    const d = await open(null);
    expect(await screen.findByText('یادآور جدید')).toBeTruthy();
    expect(screen.getByText(/زنگ بعدی:/)).toBeTruthy();
    expect(screen.getByText('دوشنبه ۱۱ آبان ۱۴۰۵، ساعت ۱۱:۰۰')).toBeTruthy();
    await fireEvent.press(screen.getByText('ذخیره'));
    expect(await screen.findByText('عنوان یادآور را وارد کنید')).toBeTruthy();
    expect(await d.repos.reminders.all()).toHaveLength(0);
    expect(router.back).not.toHaveBeenCalled();
  });

  it('new Once: title + save goes through SaveReminder and closes', async () => {
    const d = await open(null);
    await fireEvent.changeText(await screen.findByPlaceholderText('مثلاً اجاره خانه'), 'تمدید بیمه');
    await fireEvent.press(screen.getByText('ذخیره'));
    await waitFor(() => expect(router.back).toHaveBeenCalled());
    const [r] = await d.repos.reminders.all();
    expect([r!.title, show(r!.nextTriggerAt)]).toEqual(['تمدید بیمه', '1405-08-11 11:00']);
    expect(d.notify.sync).toHaveBeenCalled();
  });

  it('weekly: no day → error; sound off changes the helper (boards 24, 226)', async () => {
    await open(null);
    await fireEvent.press(await screen.findByText('هفتگی'));
    await fireEvent.press(screen.getByLabelText('دوشنبه')); // today is pre-ticked → untick
    await fireEvent.changeText(screen.getByPlaceholderText('مثلاً اجاره خانه'), 'ورزش');
    await fireEvent.press(screen.getByText('ذخیره'));
    expect(await screen.findByText('دست‌کم یک روز هفته را انتخاب کنید')).toBeTruthy();
    expect(screen.getByText('لرزش همیشه فعال است')).toBeTruthy();
    await fireEvent(screen.getByLabelText('صدای زنگ'), 'valueChange', false);
    expect(screen.getByText('بی‌صدا — فقط لرزش')).toBeTruthy();
  });

  it('monthly: «آخرین روز ماه» checkbox under the grid stores 31 (boards 220, 222; R9)', async () => {
    const d = await open(null);
    await fireEvent.changeText(await screen.findByPlaceholderText('مثلاً اجاره خانه'), 'قسط');
    await fireEvent.press(screen.getByText('ماهانه'));
    await fireEvent.press(screen.getByLabelText('انتخاب روز ماه'));
    expect(screen.getByText(/مهر تا بهمن ۳۰ روزه‌اند و اسفند ۲۹ یا ۳۰ روزه/)).toBeTruthy();
    await fireEvent.press(screen.getByRole('checkbox', { checked: false })); // tick → 31
    expect(screen.getByRole('checkbox', { checked: true })).toBeTruthy();
    await fireEvent.press(screen.getByLabelText('روز ۱۵')); // another day unticks
    expect(screen.getByRole('checkbox', { checked: false })).toBeTruthy();
    await fireEvent.press(screen.getByLabelText('روز ۳۱')); // picking 31 ticks
    expect(screen.getByRole('checkbox', { checked: true })).toBeTruthy();
    await fireEvent.press(screen.getByText('تأیید'));
    expect(screen.getByText('آخرین روز هر ماه')).toBeTruthy();
    expect(screen.getByText('۳۱ یا ۳۰ یا ۲۹ روز، بسته به ماه')).toBeTruthy();
    expect(screen.getByText('شنبه ۳۰ آبان ۱۴۰۵، ساعت ۱۱:۰۰')).toBeTruthy(); // LD02
    await fireEvent.press(screen.getByText('ذخیره'));
    await waitFor(() => expect(router.back).toHaveBeenCalled());
    const [r] = await d.repos.reminders.all();
    expect(r!.recurrence).toEqual({ kind: 'MONTHLY', dayOfMonth: 31 });
  });

  it('edit: loads the reminder; delete asks first, then removes it and hands it to Home', async () => {
    const { d } = await makeDeps('1405-08-11 10:00');
    const saved = await saveReminder(d, reminder({ id: 0, title: 'اجاره خانه', recurrence: { kind: 'DAILY', startDate: jd('1405-08-11') }, time: { hour: 9, minute: 0 } }));
    (appDeps as jest.Mock).mockResolvedValue(d);
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    await render(<ThemeProvider><EditorScreen id={saved.ok ? saved.id : 0} /></ThemeProvider>);
    expect(await screen.findByText('ویرایش یادآور')).toBeTruthy();
    expect(screen.getByDisplayValue('اجاره خانه')).toBeTruthy();
    expect(screen.getByText('تاریخ شروع')).toBeTruthy();
    await fireEvent.press(screen.getByLabelText('حذف یادآور'));
    expect(alert.mock.calls[0]![0]).toBe('حذف یادآور؟');
    expect(await d.repos.reminders.all()).toHaveLength(1);
    alert.mock.calls[0]![2]!.find((b) => b.text === 'حذف')!.onPress!();
    await waitFor(() => expect(router.back).toHaveBeenCalled());
    expect(await d.repos.reminders.all()).toHaveLength(0);
    expect(takeDeleted()?.deleted.reminder.title).toBe('اجاره خانه');
  });

  it('English: LTR strings', async () => {
    setLanguage('en');
    await open(null);
    expect(await screen.findByText('New reminder')).toBeTruthy();
    expect(screen.getByText(/Next ring:/)).toBeTruthy();
    expect(screen.getByText('Mon 11 Aban 1405, at 11:00')).toBeTruthy();
  });
});
