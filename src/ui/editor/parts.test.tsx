import { fireEvent, render, screen } from '@testing-library/react-native';
import { setLanguage } from '../../i18n/t';
import { ThemeProvider } from '../theme';
import { DayOfMonthSheet } from './DayOfMonthSheet';
import { BoxField } from './Field';
import { FrequencyTabs, WeekdayChips } from './FrequencyTabs';
import { NextRingLine, SoundRow } from './InfoRows';

jest.mock('react-native-svg', () => ({ __esModule: true, default: () => null, Path: () => null }));
const wrap = (node: React.ReactElement) => render(<ThemeProvider>{node}</ThemeProvider>);
beforeEach(() => setLanguage('fa'));

describe('editor parts', () => {
  it('FrequencyTabs: four options in board order, the selected one is marked', async () => {
    const onChange = jest.fn();
    await wrap(<FrequencyTabs value="DAILY" onChange={onChange} />);
    expect(screen.getAllByRole('radio').map((r) => r.props.accessibilityState.selected)).toEqual([false, true, false, false]);
    await fireEvent.press(screen.getByText('ماهانه'));
    expect(onChange).toHaveBeenCalledWith('MONTHLY');
  });

  it('WeekdayChips: Saturday first, toggles report the weekday', async () => {
    const onToggle = jest.fn();
    await wrap(<WeekdayChips days={new Set<0 | 1 | 2 | 3 | 4 | 5 | 6>([0, 3])} onToggle={onToggle} />);
    expect(screen.getAllByRole('checkbox').map((c) => c.props.accessibilityLabel)).toEqual(['شنبه', 'یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنج‌شنبه', 'جمعه']);
    expect(screen.getByLabelText('سه‌شنبه').props.accessibilityState.checked).toBe(true);
    await fireEvent.press(screen.getByLabelText('جمعه'));
    expect(onToggle).toHaveBeenCalledWith(6);
  });

  it('DayOfMonthSheet: checkbox below the grid ticks for 31 and unticks for other days (R9)', async () => {
    const onConfirm = jest.fn();
    await wrap(<DayOfMonthSheet value={1} onConfirm={onConfirm} onCancel={jest.fn()} />);
    expect(screen.getAllByRole('button', { name: /^روز / })).toHaveLength(31);
    expect(screen.getByRole('checkbox', { checked: false })).toBeTruthy();
    await fireEvent.press(screen.getByRole('checkbox'));
    expect(screen.getByRole('checkbox', { checked: true })).toBeTruthy();
    await fireEvent.press(screen.getByLabelText('روز ۱۵'));
    expect(screen.getByRole('checkbox', { checked: false })).toBeTruthy();
    await fireEvent.press(screen.getByLabelText('روز ۳۱'));
    expect(screen.getByRole('checkbox', { checked: true })).toBeTruthy();
    expect(screen.getByText('هر ماه در روز آخرش زنگ می‌زند: ۳۱ یا ۳۰ یا ۲۹ روز')).toBeTruthy();
    expect(screen.getByText(/اسفند ۲۹ یا ۳۰ روزه \(سال کبیسه\)/)).toBeTruthy(); // C2
    await fireEvent.press(screen.getByText('تأیید'));
    expect(onConfirm).toHaveBeenCalledWith(31);
  });

  it('SoundRow: helper and switch follow the state (boards 224, 226)', async () => {
    const onChange = jest.fn();
    const { rerender } = await wrap(<SoundRow on onChange={onChange} />);
    expect(screen.getByText('لرزش همیشه فعال است')).toBeTruthy();
    await fireEvent(screen.getByLabelText('صدای زنگ'), 'valueChange', false);
    expect(onChange).toHaveBeenCalledWith(false);
    await rerender(<ThemeProvider><SoundRow on={false} onChange={onChange} /></ThemeProvider>);
    expect(screen.getByText('بی‌صدا — فقط لرزش')).toBeTruthy();
  });

  it('BoxField shows the error instead of the note; NextRingLine prints prefix and value', async () => {
    await wrap(<><BoxField label="عنوان" error="خطا" note="یادداشت"><></></BoxField><NextRingLine value="شنبه ۲۵ مهر ۱۴۰۵، ساعت ۰۸:۰۰" /></>);
    expect(screen.getByText('خطا')).toBeTruthy();
    expect(screen.queryByText('یادداشت')).toBeNull();
    expect(screen.getByText(/زنگ بعدی:/)).toBeTruthy();
    expect(screen.getByText('شنبه ۲۵ مهر ۱۴۰۵، ساعت ۰۸:۰۰')).toBeTruthy();
  });
});
