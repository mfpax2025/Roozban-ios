import { readSettings, writeSetting } from '../data/settings';
import { decideLocale } from './localeInit';
import { applyDirection } from './rtl';
import { setLanguage } from './t';

/** Runs before the first render: decides the language, sets it and the direction. True = reload now. */
export function bootstrapLanguage(): boolean {
  const s = readSettings();
  const d = decideLocale(s.localeInitialized, s.language);
  if (d.persist) writeSetting('language', d.language);
  if (d.markInitialized) writeSetting('localeInitialized', true);
  setLanguage(d.language);
  return applyDirection(d.language);
}
