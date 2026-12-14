import { fireEvent, render, screen } from '@testing-library/react-native';
import { ThemeProvider } from '../theme';
import { JalaliDatePicker } from './JalaliDatePicker';
import { TimePicker24 } from './TimePicker24';

const wrap = (node: React.ReactElement) => render(<ThemeProvider>{node}</ThemeProvider>);
const aban10 = { year: 1405, month: 8, day: 10 };

describe('JalaliDatePicker (boards 34–35)', () => {
  it('shows weekday + date of the value and confirms a tapped day', async () => {
    const onConfirm = jest.fn();
    await wrap(<JalaliDatePicker value={aban10} today={aban10} onConfirm={onConfirm} onCancel={jest.fn()} />);
    expect(screen.getByText('یکشنبه ۱۰ آبان')).toBeTruthy();
    await fireEvent.press(screen.getByText('۱۸'));
    await fireEvent.press(screen.getByText('تأیید'));
    expect(onConfirm).toHaveBeenCalledWith({ year: 1405, month: 8, day: 18 });
  });

  it('navigates months and disables days before the minimum date', async () => {
    const onConfirm = jest.fn();
    await wrap(<JalaliDatePicker value={aban10} today={aban10} min={aban10} onConfirm={onConfirm} onCancel={jest.fn()} />);
    await fireEvent.press(screen.getByText('۹'));
    await fireEvent.press(screen.getByText('تأیید'));
    expect(onConfirm).toHaveBeenCalledWith(aban10);
    await fireEvent.press(screen.getByLabelText('ماه قبل'));
    expect(screen.getByText('آبان ۱۴۰۵')).toBeTruthy();
    await fireEvent.press(screen.getByLabelText('ماه بعد'));
    expect(screen.getByText('آذر ۱۴۰۵')).toBeTruthy();
    expect(screen.getByText('۳۰')).toBeTruthy();
  });

  it('cancel does not confirm', async () => {
    const onConfirm = jest.fn();
    const onCancel = jest.fn();
    await wrap(<JalaliDatePicker value={aban10} today={aban10} onConfirm={onConfirm} onCancel={onCancel} />);
    await fireEvent.press(screen.getByText('انصراف'));
    expect(onCancel).toHaveBeenCalled();
    expect(onConfirm).not.toHaveBeenCalled();
  });
});

describe('TimePicker24 (boards 36–37)', () => {
  it('picking an hour moves to the minute grid (00–55 step 5), then confirms', async () => {
    const onConfirm = jest.fn();
    await wrap(<TimePicker24 hour={8} minute={0} onConfirm={onConfirm} onCancel={jest.fn()} />);
    await fireEvent.press(screen.getByLabelText('ساعت ۲۳'));
    expect(screen.getByText('دقیقه (گام ۵ دقیقه‌ای)')).toBeTruthy();
    expect(screen.queryByLabelText('۵۶ دقیقه')).toBeNull();
    await fireEvent.press(screen.getByLabelText('۵۵ دقیقه'));
    await fireEvent.press(screen.getByText('تأیید'));
    expect(onConfirm).toHaveBeenCalledWith(23, 55);
  });

  it('keyboard mode accepts any minute 00–59 and blocks invalid values', async () => {
    const onConfirm = jest.fn();
    await wrap(<TimePicker24 hour={8} minute={0} onConfirm={onConfirm} onCancel={jest.fn()} />);
    await fireEvent.press(screen.getByLabelText('ورود ساعت با صفحه‌کلید'));
    const [hour, minute] = screen.getAllByLabelText(/^(ساعت|دقیقه)$/, { exact: false }).filter((n) => n.props.value !== undefined);
    await fireEvent.changeText(minute!, '۴۷');
    await fireEvent.press(screen.getByText('تأیید'));
    expect(onConfirm).toHaveBeenCalledWith(8, 47);
    await fireEvent.changeText(hour!, '۲۵');
    await fireEvent.press(screen.getByText('تأیید'));
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });
});
