import { AccessibilityInfo, StyleSheet } from 'react-native';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { ThemeProvider } from '../theme';
import { PaidButton } from './PaidButton';

const setup = async (reduce = false) => {
  jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(reduce);
  const onPaid = jest.fn();
  await render(<ThemeProvider><PaidButton onPaid={onPaid} /></ThemeProvider>);
  return { onPaid, button: screen.getByRole('button') };
};
const width = () => StyleSheet.flatten(screen.getByRole('button').props.style).width;

beforeEach(() => jest.useFakeTimers());
afterEach(() => { jest.useRealTimers(); jest.restoreAllMocks(); });

describe('PaidButton (v1.5 AN01, AN02, AN04; v1.6 PB01)', () => {
  it('AN01: a double tap within 100 ms pays exactly once', async () => {
    const { onPaid, button } = await setup();
    await fireEvent.press(button);
    await act(() => jest.advanceTimersByTime(100));
    await fireEvent.press(button);
    await act(() => jest.advanceTimersByTime(1000));
    expect(onPaid).toHaveBeenCalledTimes(1);
  });

  it('AN02: Reduce Motion pays at once', async () => {
    const { onPaid, button } = await setup(true);
    await fireEvent.press(button);
    expect(onPaid).toHaveBeenCalledTimes(1);
  });

  it('AN04: at 200 ms the check shows and nothing is paid; at 350 ms paid once', async () => {
    const { onPaid, button } = await setup();
    await fireEvent.press(button);
    await act(() => jest.advanceTimersByTime(200));
    expect(screen.getByTestId('paid-check')).toBeTruthy();
    expect(onPaid).not.toHaveBeenCalled();
    await act(() => jest.advanceTimersByTime(150));
    expect(onPaid).toHaveBeenCalledTimes(1);
  });

  it('PB01: the width is the same before the tap and while pending', async () => {
    const { button } = await setup();
    const before = width();
    await fireEvent.press(button);
    expect(width()).toBe(before);
  });
});
