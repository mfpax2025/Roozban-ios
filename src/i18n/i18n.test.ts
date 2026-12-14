import en from './en';
import fa from './fa';
import { decideLocale } from './localeInit';
import { needsReload } from './rtl';
import { setLanguage, t } from './t';

describe('first-launch language (LG01–LG05)', () => {
  it('LG01 not initialized, no choice: fa, mark initialized', () => {
    expect(decideLocale(false, null)).toEqual({ language: 'fa', markInitialized: true, persist: true });
  });
  it('LG02 not initialized, en chosen: keep en, mark initialized', () => {
    expect(decideLocale(false, 'en')).toEqual({ language: 'en', markInitialized: true, persist: false });
  });
  it('LG03 not initialized, fa chosen: keep, mark initialized', () => {
    expect(decideLocale(false, 'fa')).toEqual({ language: 'fa', markInitialized: true, persist: false });
  });
  it('LG04 initialized: nothing to do', () => {
    expect(decideLocale(true, 'en')).toEqual({ language: 'en', markInitialized: false, persist: false });
    expect(decideLocale(true, 'fa').markInitialized).toBe(false);
    expect(decideLocale(true, null).persist).toBe(false);
  });
  it('LG05 upgrade, never chose: fa', () => {
    expect(decideLocale(false, null).language).toBe('fa');
  });
});

describe('t()', () => {
  afterEach(() => setLanguage('fa'));

  it('returns Persian by default and English after setLanguage', () => {
    expect(t('today')).toBe(fa.today);
    setLanguage('en');
    expect(t('today')).toBe('Today');
  });
  it('falls back to Persian when English lacks the key (app_name), then to the key', () => {
    setLanguage('en');
    expect(en.app_name).toBeUndefined();
    expect(t('app_name')).toBe('روزبان');
    expect(t('no_such_key')).toBe('no_such_key');
  });
  it('fills %s and %1$s placeholders', () => {
    expect(t('custom_snooze_note', 'a', 'b', 'c')).toBe((fa.custom_snooze_note ?? "").replace('%1$s', 'a').replace('%2$s', 'b').replace('%3$s', 'c'));
    setLanguage('en');
    expect(t('alarm_time_cd', '8:00')).toBe('Time 8:00');
  });
  it('Persian text uses Persian ی and ک only', () => {
    const all = Object.values(fa).join('');
    expect(all).not.toMatch(/[يك]/);
  });
  it('both languages define the same keys (except app_name)', () => {
    const faKeys = Object.keys(fa).filter((k) => k !== 'app_name').sort();
    expect(Object.keys(en).sort()).toEqual(faKeys);
  });
});

describe('rtl', () => {
  it('reloads only when the direction differs', () => {
    expect(needsReload(false, 'fa')).toBe(true);
    expect(needsReload(true, 'fa')).toBe(false);
    expect(needsReload(true, 'en')).toBe(true);
    expect(needsReload(false, 'en')).toBe(false);
  });
});
