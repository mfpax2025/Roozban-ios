import { DEFAULT_SETTINGS } from '../domain/model/settings';
import { readSettings, SETTING_KEYS, writeSetting, type KeyValue } from './settings';

jest.mock('expo-sqlite/kv-store', () => ({ __esModule: true, default: {} }));

function memoryKv(initial: Record<string, string> = {}): KeyValue & { map: Map<string, string> } {
  const map = new Map(Object.entries(initial));
  return { map, getItemSync: (k) => map.get(k) ?? null, setItemSync: (k, v) => void map.set(k, v) };
}

describe('settings', () => {
  it('uses the §6.2 defaults on an empty store', () => {
    expect(readSettings(memoryKv())).toEqual({
      themeMode: 'SYSTEM', language: 'fa', localeInitialized: false, snoozeMinutes: 10,
      preNoticeEnabled: true, confirmSound: true, photoStorage: 'INTERNAL', onboardingDone: false,
      lastSeenVersion: '', lastZone: '',
    });
  });

  it('uses the §6.2 key names', () => {
    expect(Object.values(SETTING_KEYS).sort()).toEqual([
      'confirm_sound', 'language', 'last_seen_version', 'last_zone', 'locale_initialized',
      'onboarding_done', 'photo_storage', 'pre_notice_enabled', 'snooze_minutes', 'theme_mode',
    ]);
  });

  it('round-trips every value through the string store', () => {
    const kv = memoryKv();
    writeSetting('themeMode', 'DARK', kv);
    writeSetting('language', 'en', kv);
    writeSetting('localeInitialized', true, kv);
    writeSetting('snoozeMinutes', 1440, kv);
    writeSetting('preNoticeEnabled', false, kv);
    writeSetting('confirmSound', false, kv);
    writeSetting('photoStorage', 'GALLERY', kv);
    writeSetting('onboardingDone', true, kv);
    writeSetting('lastSeenVersion', '1.0.0', kv);
    writeSetting('lastZone', 'Asia/Tehran', kv);
    expect(kv.map.get('snooze_minutes')).toBe('1440');
    expect(kv.map.get('locale_initialized')).toBe('true');
    expect(readSettings(kv)).toEqual({
      themeMode: 'DARK', language: 'en', localeInitialized: true, snoozeMinutes: 1440,
      preNoticeEnabled: false, confirmSound: false, photoStorage: 'GALLERY', onboardingDone: true,
      lastSeenVersion: '1.0.0', lastZone: 'Asia/Tehran',
    });
  });

  it('falls back to the default for values outside the allowed set', () => {
    const kv = memoryKv({
      theme_mode: 'PINK', language: 'de', snooze_minutes: '7', photo_storage: 'CLOUD',
      confirm_sound: 'yes', onboarding_done: '1',
    });
    expect(readSettings(kv)).toEqual(DEFAULT_SETTINGS);
  });
});
