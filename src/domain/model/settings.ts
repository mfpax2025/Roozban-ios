/** Settings (TECHNICAL-iOS §6.2). The store is `src/data/settings.ts`. */
import type { PhotoStorage } from './attachment';

export type { PhotoStorage } from './attachment';

export type ThemeMode = 'SYSTEM' | 'LIGHT' | 'DARK';
export type Language = 'fa' | 'en';

export const SNOOZE_MINUTES = [5, 10, 15, 30, 60, 120, 180, 360, 720, 1440] as const;
export type SnoozeMinutes = (typeof SNOOZE_MINUTES)[number];

export interface Settings {
  readonly themeMode: ThemeMode;
  readonly language: Language;
  readonly localeInitialized: boolean;
  readonly snoozeMinutes: SnoozeMinutes;
  readonly preNoticeEnabled: boolean;
  readonly confirmSound: boolean;
  readonly photoStorage: PhotoStorage;
  readonly onboardingDone: boolean;
  readonly lastSeenVersion: string;
  readonly lastZone: string; // Time-zone change detection (§7.6).
}

export const DEFAULT_SETTINGS: Settings = {
  themeMode: 'SYSTEM',
  language: 'fa',
  localeInitialized: false,
  snoozeMinutes: 10,
  preNoticeEnabled: true,
  confirmSound: true,
  photoStorage: 'INTERNAL',
  onboardingDone: false,
  lastSeenVersion: '',
  lastZone: '',
};
