// Android v1.0 §11.3 (1 dp = 1 pt).
export const shapes = {
  extraSmall: 8,
  small: 12,
  medium: 16,
  large: 24,
  extraLarge: 28,
  pill: 999,
} as const;

export const spacing = {
  screenPadding: 16,
  cardPaddingVertical: 14,
  cardPaddingStart: 16,
  sectionHeaderHeight: 36,
  listBottomPadding: 96,
  minTouchTarget: 48,
  fabHeight: 56,
  primaryButtonHeight: 56,
} as const;
