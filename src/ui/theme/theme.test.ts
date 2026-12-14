import { darkColors, lightColors } from './colors';
import { paidDelay } from './motion';
import { resolveScheme } from './index';
import { typography } from './typography';

describe('theme tokens (Android v1.0 §11)', () => {
  it('has the palette anchors and the two extra tokens', () => {
    expect(lightColors.primary).toBe('#13636F');
    expect(darkColors.primary).toBe('#84D2DE');
    expect(lightColors.overdueContainer).toBe('#FFEDEA');
    expect(darkColors.overdueContainer).toBe('#33191A');
    expect(lightColors.viewerBackground).toBe('#0A0D0E');
    expect(darkColors.viewerBackground).toBe('#0A0D0E');
    expect(lightColors.scrimAlpha).toBe(0.32);
    expect(darkColors.scrimAlpha).toBe(0.56);
  });
  it('light and dark define every role', () => {
    expect(Object.keys(darkColors).sort()).toEqual(Object.keys(lightColors).sort());
  });
  it('type scale matches the table', () => {
    expect(typography.displayLarge).toEqual({ fontFamily: 'Vazirmatn-Light', fontSize: 80, lineHeight: 88 });
    expect(typography.titleLarge.fontFamily).toBe('Vazirmatn-Bold');
    expect(typography.labelMedium).toEqual({ fontFamily: 'Vazirmatn-Medium', fontSize: 12, lineHeight: 16 });
  });
  it('resolves the scheme from the mode', () => {
    expect(resolveScheme('SYSTEM', 'dark')).toBe('dark');
    expect(resolveScheme('SYSTEM', null)).toBe('light');
    expect(resolveScheme('LIGHT', 'dark')).toBe('light');
    expect(resolveScheme('DARK', 'light')).toBe('dark');
  });
  it('Paid commits at once with reduce motion', () => {
    expect(paidDelay(false)).toBe(350);
    expect(paidDelay(true)).toBe(0);
  });
});
