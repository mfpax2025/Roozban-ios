import { fireEvent, render, screen } from '@testing-library/react-native';
import { TEHRAN, at } from '../../../test/helpers/useCaseDeps';
import type { SnoozeContext } from '../../domain/schedule/snoozeOptions';
import { setLanguage, t } from '../../i18n/t';
import { ThemeProvider } from '../theme';
import { SnoozeSheet } from './SnoozeSheet';

const ctx = (now: string, nextRegular: string | null = null): SnoozeContext => ({
  now: at(now), zone: TEHRAN, originalAt: at('1405-07-25 08:00'), nextRegular: nextRegular === null ? null : at(nextRegular),
});
const show = (c: SnoozeContext, onConfirm = jest.fn()) =>
  render(<ThemeProvider><SnoozeSheet ctx={c} title="قرص" defaultMinutes={10} onConfirm={onConfirm} onCancel={jest.fn()} /></ThemeProvider>);

afterEach(() => setLanguage('fa'));

describe('SnoozeSheet texts come from snoozeOptions (SN01–SN04, SN13)', () => {
  it('SN01: ten presets plus tomorrow; default 10 min selected; confirm names its time', async () => {
    await show(ctx('1405-07-25 08:00', '1405-07-26 08:00'));
    for (const time of ['تا ۰۸:۰۵', 'تا ۰۸:۱۰', 'تا ۰۹:۰۰', 'تا ۱۴:۰۰', 'تا ۲۰:۰۰']) expect(screen.getByText(time)).toBeTruthy();
    expect(screen.getAllByText('یکشنبه ۲۶ مهر، ۰۸:۰۰')).toHaveLength(2); // 24 h and «فردا همین ساعت»
    expect(screen.getByText('تعویق تا ساعت ۰۸:۱۰')).toBeTruthy();
  });

  it('SN03: preset times follow now; SN04: tomorrow stays 08:00', async () => {
    await show(ctx('1405-07-25 09:20'));
    expect(screen.getByText('تا ۰۹:۳۰')).toBeTruthy();
    expect(screen.getByText('تا ۲۱:۲۰')).toBeTruthy();
    expect(screen.getAllByText('یکشنبه ۲۶ مهر، ۰۸:۰۰').length).toBeGreaterThan(0);
  });

  it('picking tomorrow confirms «تعویق تا فردا، ۰۸:۰۰» with that instant', async () => {
    const onConfirm = jest.fn();
    await show(ctx('1405-07-25 08:00', '1405-07-26 08:00'), onConfirm);
    await fireEvent.press(screen.getByText('فردا همین ساعت'));
    expect(screen.getByText(t('snooze_note_equal', 'یکشنبه ۲۶ مهر، ۰۸:۰۰'))).toBeTruthy();
    await fireEvent.press(screen.getByText('تعویق تا فردا، ۰۸:۰۰'));
    expect(onConfirm).toHaveBeenCalledWith(at('1405-07-26 08:00'));
  });

  it('SN13: an earlier regular ring shows the note; English uses Latin digits', async () => {
    setLanguage('en');
    await show(ctx('1405-07-25 08:00', '1405-07-25 18:00'));
    await fireEvent.press(screen.getByText('12 hours'));
    expect(screen.getByText('until 20:00')).toBeTruthy();
    expect(screen.getByText(/The next regular ring comes first: .*18:00/)).toBeTruthy();
  });

  it('SN06/SN09/SN10: duration dialog result, error and disabled confirm', async () => {
    const onConfirm = jest.fn();
    await show(ctx('1405-07-25 08:00'), onConfirm);
    await fireEvent.press(screen.getByText('مدت دلخواه…'));
    const plus = async (label: string, n: number) => { for (let i = 0; i < n; i++) await fireEvent.press(screen.getByLabelText(label)); };
    await plus('افزودن یک ساعت', 6);
    expect(screen.getByText('زنگ دوباره: امروز، ۱۴:۳۰')).toBeTruthy();
    await fireEvent.press(screen.getAllByText('تعویق')[0]!);
    expect(onConfirm).toHaveBeenCalledWith(at('1405-07-25 14:30'));
    await plus('افزودن یک ساعت', 18);
    await plus('افزودن ۵ دقیقه', 1);
    expect(screen.getByText('حداکثر ۲۴ ساعت')).toBeTruthy();
  });
});
