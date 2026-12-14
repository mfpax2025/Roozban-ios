import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { readSettings, writeSetting } from '../../src/data/settings';
import { setLanguage } from '../../src/i18n/t';
import { appDeps } from '../../src/notify/runtime';
import { ThemeProvider } from '../../src/ui/theme';
import Home from '../../app/index';
import { NOW_F, seedFixtureF } from '../fixtures/fixtureF';
import { reminder } from '../helpers/builders';
import { stashDeleted } from '../../src/ui/editor/pendingDelete';
import { deleteReminder, saveReminder } from '../../src/domain/usecase/reminders';
import { at, useCaseDeps as makeDeps } from '../helpers/useCaseDeps';

jest.mock('expo-router', () => {
  const { useEffect } = jest.requireActual('react');
  return {
    Redirect: () => null, router: { push: jest.fn(), setParams: jest.fn() }, useLocalSearchParams: jest.fn(),
    useFocusEffect: (cb: () => void) => useEffect(cb, [cb]),
  };
});
jest.mock('react-native-svg', () => ({ __esModule: true, default: () => null, Path: () => null }));
jest.mock('react-native-safe-area-context', () => ({ SafeAreaView: jest.requireActual('react-native').View }));
jest.mock('../../src/notify/runtime', () => ({ appDeps: jest.fn(), activate: jest.fn(async () => {}) }));
jest.mock('../../src/photos/store', () => ({ photoFiles: { exists: async (name: string) => name === 'keep.jpg' } }));
jest.mock('../../src/data/settings', () => ({ readSettings: jest.fn(() => ({ onboardingDone: true, lastSeenVersion: '1.0.0' })), writeSetting: jest.fn() }));
jest.mock('expo-constants', () => ({ expoConfig: { version: '1.0.0' } }));

const show = async (params = {}) => {
  (useLocalSearchParams as jest.Mock).mockReturnValue(params);
  return await render(<ThemeProvider><Home /></ThemeProvider>);
};
beforeEach(() => setLanguage('fa'));

describe('Home screen (boards 10, 50–55)', () => {
  it('fixture F: header, section order, late badges, Paid → snackbar → undo (AN03: the card returns to «معوق»)', async () => {
    const { d } = await makeDeps(NOW_F);
    await seedFixtureF(d);
    (appDeps as jest.Mock).mockResolvedValue(d);
    await show();
    expect(await screen.findByText('شنبه ۲۵ مهر ۱۴۰۵')).toBeTruthy();
    const heads = ['معوق', 'امروز', 'پیش‌رو'].map((h) => screen.getByText(h));
    expect(heads).toHaveLength(3);
    expect(screen.queryByText('غیرفعال')).toBeNull();
    for (const late of ['۳۶ روز تأخیر', '۵ روز تأخیر', '۲ روز تأخیر']) expect(screen.getByText(late)).toBeTruthy();
    expect(screen.getByText('قبض برق')).toBeTruthy();
    expect(screen.getAllByText('پرداخت شد')).toHaveLength(4); // P4, P5, P6, R5 due today

    fireEvent.press(screen.getAllByText('پرداخت شد')[2]!); // P6 (LV2)
    expect(await screen.findByText('پرداخت ثبت شد')).toBeTruthy();
    await waitFor(() => expect(screen.queryByText('۲ روز تأخیر')).toBeNull());
    await fireEvent.press(screen.getByText('بازگردانی'));
    expect(await screen.findByText('۲ روز تأخیر')).toBeTruthy();
    expect(screen.getAllByText('پرداخت شد')).toHaveLength(4); // AN03: P6 is back in its section, payable again
  });

  it('HP03: the pager shows this month, and tapping the forecast page opens summary/1405-08', async () => {
    const { d } = await makeDeps(NOW_F);
    await seedFixtureF(d);
    (appDeps as jest.Mock).mockResolvedValue(d);
    await show();
    expect(await screen.findByText('مانده این ماه، مهر ۱۴۰۵')).toBeTruthy();
    fireEvent.press(screen.getByLabelText(/پیش‌بینی آبان ۱۴۰۵/));
    expect(router.push).toHaveBeenCalledWith('/summary/1405-08');
  });

  it('HP04: no financial reminders → no pager card, no dots', async () => {
    const { d } = await makeDeps(NOW_F);
    await saveReminder(d, reminder({ id: 0, finance: null, recurrence: { kind: 'DAILY', startDate: 0 } }));
    (appDeps as jest.Mock).mockResolvedValue(d);
    await show();
    expect(await screen.findByText('اجاره')).toBeTruthy();
    expect(screen.queryByTestId('summary-pager')).toBeNull();
    expect(screen.queryByTestId('dot-0')).toBeNull();
  });

  it('empty state when there are no reminders', async () => {
    const { d } = await makeDeps(NOW_F);
    (appDeps as jest.Mock).mockResolvedValue(d);
    await show();
    expect(await screen.findByText('هنوز یادآوری نساخته‌اید')).toBeTruthy();
  });

  it('empty button and FAB open the new-reminder editor; a card tap opens its editor', async () => {
    const { d } = await makeDeps(NOW_F);
    (appDeps as jest.Mock).mockResolvedValue(d);
    const first = await show();
    await fireEvent.press(await screen.findByText('ساخت اولین یادآور'));
    expect(router.push).toHaveBeenLastCalledWith('/editor/new');
    first.unmount();
    const saved = await saveReminder(d, reminder({ id: 0, recurrence: { kind: 'DAILY', startDate: 0 } }));
    await show();
    await fireEvent.press(await screen.findByText('اجاره'));
    expect(router.push).toHaveBeenLastCalledWith(`/editor/${saved.ok ? saved.id : 0}`);
    await fireEvent.press(screen.getByText('یادآور جدید'));
    expect(router.push).toHaveBeenLastCalledWith('/editor/new');
  });

  it('a reminder deleted in the editor shows «یادآور حذف شد»; بازگردانی restores it (L10)', async () => {
    const { d } = await makeDeps(NOW_F);
    const saved = await saveReminder(d, reminder({ id: 0, recurrence: { kind: 'DAILY', startDate: 0 } }));
    (appDeps as jest.Mock).mockResolvedValue(d);
    stashDeleted(d, (await deleteReminder(d, saved.ok ? saved.id : 0))!);
    await show();
    expect(await screen.findByText('یادآور حذف شد')).toBeTruthy();
    await fireEvent.press(screen.getByText('بازگردانی'));
    expect(await screen.findByText('اجاره')).toBeTruthy();
  });

  it('undo of a delete restores only the photo rows whose file still exists (AT08)', async () => {
    const { d } = await makeDeps(NOW_F);
    const saved = await saveReminder(d, reminder({ id: 0, recurrence: { kind: 'DAILY', startDate: 0 } }));
    const id = saved.ok ? saved.id : 0;
    for (const [position, location] of ['keep.jpg', 'lost.jpg'].entries()) {
      await d.repos.attachments.save({ id: 0, ownerType: 'REMINDER', ownerId: id, storage: 'INTERNAL', location, width: 1, height: 1, sizeBytes: 1, position, createdAt: 1 });
    }
    (appDeps as jest.Mock).mockResolvedValue(d);
    stashDeleted(d, (await deleteReminder(d, id))!);
    await show();
    await fireEvent.press(await screen.findByText('بازگردانی'));
    await waitFor(async () => expect((await d.repos.attachments.forOwner('REMINDER', id)).map((a) => a.location)).toEqual(['keep.jpg']));
  });

  it('?snoozedUntil shows the «تعویق تا» snackbar (BACKLOG iOS-12)', async () => {
    const { d } = await makeDeps(NOW_F);
    (appDeps as jest.Mock).mockResolvedValue(d);
    await show({ snoozedUntil: String(at('1405-07-25 10:10')) });
    expect(await screen.findByText('تعویق تا ساعت ۱۰:۱۰')).toBeTruthy();
  });

  it('English: LTR strings', async () => {
    setLanguage('en');
    const { d } = await makeDeps(NOW_F);
    await seedFixtureF(d);
    (appDeps as jest.Mock).mockResolvedValue(d);
    await show();
    expect(await screen.findByText('Overdue')).toBeTruthy();
    expect(screen.getByText('Upcoming')).toBeTruthy();
  });
});

describe("What's new (iOS-29)", () => {
  it('shows once for a new version, in Persian, and «متوجه شدم» marks it seen', async () => {
    const { d } = await makeDeps(NOW_F);
    (appDeps as jest.Mock).mockResolvedValue(d);
    (readSettings as jest.Mock).mockReturnValue({ onboardingDone: true, lastSeenVersion: '' });
    await show();
    expect(await screen.findByText('تازه‌های نسخه ۱٫۰٫۰')).toBeTruthy();
    expect(screen.getByText('•  کاملاً آفلاین')).toBeTruthy();
    fireEvent.press(screen.getByText('متوجه شدم'));
    expect(writeSetting).toHaveBeenCalledWith('lastSeenVersion', '1.0.0');
    await waitFor(() => expect(screen.queryByText('متوجه شدم')).toBeNull());
  });
  it('is not shown when the version was already seen', async () => {
    const { d } = await makeDeps(NOW_F);
    (appDeps as jest.Mock).mockResolvedValue(d);
    (readSettings as jest.Mock).mockReturnValue({ onboardingDone: true, lastSeenVersion: '1.0.0' });
    await show();
    expect(screen.queryByText('متوجه شدم')).toBeNull();
  });
});
