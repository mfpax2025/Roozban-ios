// Android v1.0 §11.1 (+ overdueContainer v1.1 §11, viewerBackground v1.2 §10). Dynamic color is off.
export type Colors = {
  primary: string; onPrimary: string; primaryContainer: string; onPrimaryContainer: string;
  secondary: string; onSecondary: string; secondaryContainer: string; onSecondaryContainer: string;
  tertiary: string; onTertiary: string; tertiaryContainer: string; onTertiaryContainer: string;
  error: string; onError: string; errorContainer: string; onErrorContainer: string;
  background: string; onBackground: string; surface: string; onSurface: string;
  surfaceContainerLowest: string; surfaceContainerLow: string; surfaceContainer: string;
  surfaceContainerHigh: string; surfaceContainerHighest: string;
  surfaceVariant: string; surfaceDim: string; surfaceBright: string; onSurfaceVariant: string;
  outline: string; outlineVariant: string;
  inverseSurface: string; inverseOnSurface: string; inversePrimary: string;
  scrim: string; scrimAlpha: number;
  overdueContainer: string; viewerBackground: string;
};

export const lightColors: Colors = {
  primary: '#13636F', onPrimary: '#FFFFFF', primaryContainer: '#C3E8EE', onPrimaryContainer: '#034E57',
  secondary: '#4A6267', onSecondary: '#FFFFFF', secondaryContainer: '#CFE5E9', onSecondaryContainer: '#334A4E',
  tertiary: '#4A5C8F', onTertiary: '#FFFFFF', tertiaryContainer: '#DCE1FF', onTertiaryContainer: '#32447A',
  error: '#BA1A1A', onError: '#FFFFFF', errorContainer: '#FFDAD6', onErrorContainer: '#93000A',
  background: '#F6FAFA', onBackground: '#161D1E', surface: '#F6FAFA', onSurface: '#161D1E',
  surfaceContainerLowest: '#FFFFFF', surfaceContainerLow: '#EDF3F4', surfaceContainer: '#E9EFF0',
  surfaceContainerHigh: '#E3E9EA', surfaceContainerHighest: '#DDE4E5',
  surfaceVariant: '#DBE4E6', surfaceDim: '#D6DBDC', surfaceBright: '#F6FAFA', onSurfaceVariant: '#3F494B',
  outline: '#6F797B', outlineVariant: '#BFC8CA',
  inverseSurface: '#2B3133', inverseOnSurface: '#ECF2F3', inversePrimary: '#84D2DE',
  scrim: '#000000', scrimAlpha: 0.32,
  overdueContainer: '#FFEDEA', viewerBackground: '#0A0D0E',
};

export const darkColors: Colors = {
  primary: '#84D2DE', onPrimary: '#00363D', primaryContainer: '#034E57', onPrimaryContainer: '#A6EEFA',
  secondary: '#B1CBD0', onSecondary: '#1C3438', secondaryContainer: '#334A4E', onSecondaryContainer: '#CFE5E9',
  tertiary: '#B7C4FF', onTertiary: '#1B2D60', tertiaryContainer: '#32447A', onTertiaryContainer: '#DCE1FF',
  error: '#FFB4AB', onError: '#690005', errorContainer: '#93000A', onErrorContainer: '#FFDAD6',
  background: '#0E1415', onBackground: '#DEE4E5', surface: '#0E1415', onSurface: '#DEE4E5',
  surfaceContainerLowest: '#090F10', surfaceContainerLow: '#161D1E', surfaceContainer: '#1A2122',
  surfaceContainerHigh: '#242B2C', surfaceContainerHighest: '#2F3637',
  surfaceVariant: '#3F484A', surfaceDim: '#0E1415', surfaceBright: '#343A3B', onSurfaceVariant: '#BFC8CA',
  outline: '#899294', outlineVariant: '#3F494B',
  inverseSurface: '#DEE4E5', inverseOnSurface: '#2B3133', inversePrimary: '#13636F',
  scrim: '#000000', scrimAlpha: 0.56,
  overdueContainer: '#33191A', viewerBackground: '#0A0D0E',
};
