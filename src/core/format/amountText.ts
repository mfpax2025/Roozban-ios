/** Amounts are integer Toman (Android v1.1 §8.1). Never Intl. */
import { localize, toLatin } from './digits';

export const MAX_AMOUNT = 999_999_999_999;
const SEPARATORS = /[\s,٬،‌.]/g;

const UNITS = {
  fa: { parts: ['میلیارد', 'میلیون', 'هزار', ''], and: ' و ', toman: 'تومان', group: '٬' },
  en: { parts: ['billion', 'million', 'thousand', ''], and: ' ', toman: 'Toman', group: ',' },
} as const;
const CHUNKS = [1_000_000_000, 1_000_000, 1_000, 1] as const;

/** «۵۰٬۳۵۰٬۰۰۰» / "50,350,000". */
export function group(amount: number, persian: boolean): string {
  const sep = persian ? UNITS.fa.group : UNITS.en.group;
  return localize(String(amount).replace(/\B(?=(\d{3})+$)/g, sep), persian);
}

/** «۱ هزار و ۵۰۰ تومان» / "1 thousand 500 Toman"; zero parts omitted. */
export function words(amount: number, persian: boolean): string {
  const u = persian ? UNITS.fa : UNITS.en;
  const parts: string[] = [];
  let rest = amount;
  CHUNKS.forEach((size, i) => {
    const n = Math.floor(rest / size);
    rest -= n * size;
    if (n === 0) return;
    const label = u.parts[i]!;
    parts.push(localize(String(n), persian) + (label ? ` ${label}` : ''));
  });
  if (parts.length === 0) parts.push(localize('0', persian));
  return `${parts.join(u.and)} ${u.toman}`;
}

/** Persian/Latin digits and separators → integer Toman; no digits or more than 12 digits → null. */
export function parse(input: string): number | null {
  const digits = toLatin(input).replace(SEPARATORS, '');
  return /^[0-9]{1,12}$/.test(digits) ? Number(digits) : null;
}
