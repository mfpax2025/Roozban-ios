// Android v1.0 §11.2 — size / line height in pt, Vazirmatn weight 300–700, one family per weight.
export const fontFamilies = {
  '300': 'Vazirmatn-Light',
  '400': 'Vazirmatn-Regular',
  '500': 'Vazirmatn-Medium',
  '600': 'Vazirmatn-SemiBold',
  '700': 'Vazirmatn-Bold',
} as const;

export const fontFiles = {
  'Vazirmatn-Light': require('../../../assets/fonts/vazirmatn_light.ttf'),
  'Vazirmatn-Regular': require('../../../assets/fonts/vazirmatn_regular.ttf'),
  'Vazirmatn-Medium': require('../../../assets/fonts/vazirmatn_medium.ttf'),
  'Vazirmatn-SemiBold': require('../../../assets/fonts/vazirmatn_semibold.ttf'),
  'Vazirmatn-Bold': require('../../../assets/fonts/vazirmatn_bold.ttf'),
};

type Weight = keyof typeof fontFamilies;
export type TextStyleToken = { fontFamily: string; fontSize: number; lineHeight: number };

const style = (fontSize: number, lineHeight: number, weight: Weight): TextStyleToken => ({
  fontFamily: fontFamilies[weight],
  fontSize,
  lineHeight,
});

export const typography = {
  displayLarge: style(80, 88, '300'),
  displayMedium: style(46, 52, '400'),
  headlineMedium: style(26, 36, '700'),
  headlineSmall: style(20, 28, '600'),
  titleLarge: style(22, 30, '700'),
  titleMedium: style(16, 24, '600'),
  titleSmall: style(14, 20, '600'),
  bodyLarge: style(16, 24, '400'),
  bodyMedium: style(14, 22, '400'),
  bodySmall: style(13, 20, '400'),
  labelLarge: style(15, 20, '600'),
  labelMedium: style(12, 16, '500'),
} as const;
