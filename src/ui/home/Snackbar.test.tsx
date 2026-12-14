import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { ThemeProvider } from '../theme';
import { Snackbar } from './Snackbar';

describe('Snackbar', () => {
  it('shows the message, runs the action once and closes; closes itself after 5 s', async () => {
    jest.useFakeTimers();
    const [run, onDismiss] = [jest.fn(async () => {}), jest.fn()];
    await render(<ThemeProvider><Snackbar snack={{ message: 'پرداخت ثبت شد', action: { label: 'بازگردانی', run } }} onDismiss={onDismiss} /></ThemeProvider>);
    expect(screen.getByText('پرداخت ثبت شد')).toBeTruthy();
    await fireEvent.press(screen.getByText('بازگردانی'));
    expect(run).toHaveBeenCalledTimes(1);
    expect(onDismiss).toHaveBeenCalledTimes(1);
    await act(() => jest.advanceTimersByTime(5000));
    expect(onDismiss).toHaveBeenCalledTimes(2);
    jest.useRealTimers();
  });
});
