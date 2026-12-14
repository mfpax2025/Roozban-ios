import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { ThemeProvider } from '../theme';
import { HOLD_MS, LongPressButton } from './LongPressButton';

const LABEL = 'بستن زنگ';

async function setup(props: { tapHint?: boolean } = {}) {
  const onConfirm = jest.fn();
  await render(
    <ThemeProvider>
      <LongPressButton label={LABEL} onConfirm={onConfirm} {...props} />
    </ThemeProvider>,
  );
  return { onConfirm, button: screen.getByRole('button') };
}

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

describe('LongPressButton (Android §10.3, C1)', () => {
  it('released before 1 s: nothing, and the hold hint appears', async () => {
    const { onConfirm, button } = await setup();
    await fireEvent(button, 'pressIn');
    await act(() => jest.advanceTimersByTime(HOLD_MS - 1));
    await fireEvent(button, 'pressOut');
    await act(() => jest.advanceTimersByTime(5000));
    expect(onConfirm).not.toHaveBeenCalled();
    expect(screen.getByText('برای بستن، نگه دارید')).toBeTruthy();
  });

  it('held 1 s: confirms exactly once, even when held longer and pressed again', async () => {
    const { onConfirm, button } = await setup();
    await fireEvent(button, 'pressIn');
    await act(() => jest.advanceTimersByTime(HOLD_MS));
    expect(onConfirm).toHaveBeenCalledTimes(1);
    await act(() => jest.advanceTimersByTime(3000));
    await fireEvent(button, 'pressOut');
    await fireEvent(button, 'pressIn');
    await act(() => jest.advanceTimersByTime(HOLD_MS * 2));
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it('accessibility action dismisses directly', async () => {
    const { onConfirm, button } = await setup();
    expect(button.props.accessibilityActions).toEqual(expect.arrayContaining([{ name: 'activate', label: LABEL }]));
    await fireEvent(button, 'accessibilityAction', { nativeEvent: { actionName: 'activate' } });
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it('no tap hint when the screen shows a permanent one', async () => {
    const { button } = await setup({ tapHint: false });
    await fireEvent(button, 'pressIn');
    await fireEvent(button, 'pressOut');
    expect(screen.queryByText('برای بستن، نگه دارید')).toBeNull();
  });
});
