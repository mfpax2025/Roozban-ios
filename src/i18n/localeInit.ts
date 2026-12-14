import type { Language } from './t';

export type LocaleDecision = { language: Language; markInitialized: boolean; persist: boolean };

/**
 * First-launch language rule (Android v1.2 §8.1, LG01–LG05). `chosen` is the stored language the user
 * picked, or null when none. Persian is used regardless of the phone's language.
 */
export function decideLocale(initialized: boolean, chosen: Language | null): LocaleDecision {
  if (initialized) return { language: chosen ?? 'fa', markInitialized: false, persist: false };
  if (chosen) return { language: chosen, markInitialized: true, persist: false };
  return { language: 'fa', markInitialized: true, persist: true };
}
