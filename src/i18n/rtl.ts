import { DevSettings, I18nManager } from 'react-native';
import type { Language } from './t';

/** The reload is needed only when the layout direction in force differs from the language's. */
export const needsReload = (isRTL: boolean, language: Language): boolean => isRTL !== (language === 'fa');

/** Sets the direction for `language`; returns true when the app must reload for it to take effect. */
export function applyDirection(language: Language): boolean {
  I18nManager.allowRTL(true);
  I18nManager.forceRTL(language === 'fa');
  return needsReload(I18nManager.isRTL, language);
}

export async function reloadApp(): Promise<void> {
  try {
    const Updates = await import('expo-updates');
    await Updates.reloadAsync();
  } catch {
    DevSettings.reload();
  }
}
