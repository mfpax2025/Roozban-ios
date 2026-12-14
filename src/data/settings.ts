/** Settings store over `expo-sqlite/kv-store` (TECHNICAL-iOS §6.2). Synchronous: read before first render. */
import Storage from 'expo-sqlite/kv-store';
import { DEFAULT_SETTINGS, SNOOZE_MINUTES, type Settings } from '../domain/model/settings';

export interface KeyValue {
  getItemSync(key: string): string | null;
  setItemSync(key: string, value: string): void;
}

export const SETTING_KEYS: Readonly<Record<keyof Settings, string>> = {
  themeMode: 'theme_mode',
  language: 'language',
  localeInitialized: 'locale_initialized',
  snoozeMinutes: 'snooze_minutes',
  preNoticeEnabled: 'pre_notice_enabled',
  confirmSound: 'confirm_sound',
  photoStorage: 'photo_storage',
  onboardingDone: 'onboarding_done',
  lastSeenVersion: 'last_seen_version',
  lastZone: 'last_zone',
};

/** Keys whose value must be one of a fixed list; anything else falls back to the default. */
const ALLOWED: Partial<Record<keyof Settings, readonly unknown[]>> = {
  themeMode: ['SYSTEM', 'LIGHT', 'DARK'],
  language: ['fa', 'en'],
  snoozeMinutes: SNOOZE_MINUTES,
  photoStorage: ['INTERNAL', 'GALLERY'],
};

function decode<K extends keyof Settings>(key: K, raw: string | null): Settings[K] {
  const fallback = DEFAULT_SETTINGS[key];
  if (raw === null) return fallback;
  const value =
    typeof fallback === 'boolean'
      ? (raw === 'true' ? true : raw === 'false' ? false : undefined)
      : typeof fallback === 'number' ? Number(raw) : raw;
  const allowed = ALLOWED[key];
  const ok = value !== undefined && (allowed ? allowed.includes(value) : typeof value === typeof fallback);
  return ok ? (value as Settings[K]) : fallback;
}

export function readSettings(kv: KeyValue = Storage): Settings {
  const keys = Object.keys(SETTING_KEYS) as (keyof Settings)[];
  return Object.fromEntries(keys.map((k) => [k, decode(k, kv.getItemSync(SETTING_KEYS[k]))])) as unknown as Settings;
}

export function writeSetting<K extends keyof Settings>(key: K, value: Settings[K], kv: KeyValue = Storage): void {
  kv.setItemSync(SETTING_KEYS[key], String(value));
}
