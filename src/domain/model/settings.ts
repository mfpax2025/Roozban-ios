/** Settings value types (TECHNICAL-iOS §6.2); keys, defaults and the store come in iOS-06. */
export type { PhotoStorage } from './attachment';

export type ThemeMode = 'SYSTEM' | 'LIGHT' | 'DARK';
export type Language = 'fa' | 'en';

export const SNOOZE_MINUTES = [5, 10, 15, 30, 60, 120, 180, 360, 720, 1440] as const;
export type SnoozeMinutes = (typeof SNOOZE_MINUTES)[number];
