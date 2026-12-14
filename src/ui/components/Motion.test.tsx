import { act, render, screen } from '@testing-library/react-native';
import { AccessibilityInfo, StyleSheet, Text } from 'react-native';
import { ThemeProvider } from '../theme';
import { EnterView, Fill, GrowBar } from './Motion';

const show = async (reduce: boolean, ui: React.ReactElement) => {
  jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(reduce);
  await render(<ThemeProvider>{ui}</ThemeProvider>);
  await act(async () => {});
};
afterEach(() => jest.restoreAllMocks());

describe('Motion (iOS-28)', () => {
  it('GrowBar starts at 0 when motion is on', async () => {
    await show(false, <GrowBar fraction={0.5} height={4} color="#000" />);
    expect(StyleSheet.flatten(screen.getByTestId('grow-bar').props.style).width).not.toBe('50%');
  });

  it('GrowBar renders the final width at once under Reduce Motion', async () => {
    await show(true, <GrowBar fraction={0.5} height={4} color="#000" />);
    expect(StyleSheet.flatten(screen.getByTestId('grow-bar').props.style).width).toBe('50%');
  });

  it('Fill shows the selected state at once under Reduce Motion', async () => {
    await show(true, <Fill on color="#000" />);
    expect(StyleSheet.flatten(screen.getByTestId('fill').props.style).opacity).toBe(1);
  });

  it('EnterView under Reduce Motion is fully visible, untransformed', async () => {
    await show(true, <EnterView slide={32}><Text>x</Text></EnterView>);
    expect(screen.getByText('x')).toBeTruthy();
    expect(screen.getByText('x').parent?.props.style).not.toHaveProperty('transform');
  });
});
