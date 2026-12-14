import en from './en';
import fa from './fa';

export type Language = 'fa' | 'en';
const dictionaries: Record<Language, Record<string, string>> = { fa, en };
let current: Language = 'fa';

export const setLanguage = (l: Language): void => {
  current = l;
};
export const getLanguage = (): Language => current;

/** Translate `key`; falls back to Persian, then to the key. Fills `%s` and `%1$s` placeholders in order. */
export function t(key: string, ...args: (string | number)[]): string {
  const text = dictionaries[current][key] ?? fa[key] ?? key;
  let next = 0;
  return text.replace(/%(?:(\d+)\$)?s/g, (_m, n?: string) => String(args[n ? Number(n) - 1 : next++] ?? ''));
}
