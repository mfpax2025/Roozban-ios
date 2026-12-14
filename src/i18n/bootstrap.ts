import Storage from 'expo-sqlite/kv-store';
import { decideLocale } from './localeInit';
import { applyDirection } from './rtl';
import { setLanguage, type Language } from './t';

/** Temporary home of the two keys until the settings repository (TECHNICAL-iOS §6.2, Phase iOS-06). */
const LANGUAGE = 'language';
const INITIALIZED = 'locale_initialized';

/** Runs before the first render: decides the language, sets it and the direction. True = reload now. */
export function bootstrapLanguage(): boolean {
  const stored = Storage.getItemSync(LANGUAGE);
  const chosen: Language | null = stored === 'fa' || stored === 'en' ? stored : null;
  const d = decideLocale(Storage.getItemSync(INITIALIZED) === 'true', chosen);
  if (d.persist) Storage.setItemSync(LANGUAGE, d.language);
  if (d.markInitialized) Storage.setItemSync(INITIALIZED, 'true');
  setLanguage(d.language);
  return applyDirection(d.language);
}
