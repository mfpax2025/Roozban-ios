import en from '../../i18n/strings/en/core';
import fa from '../../i18n/strings/fa/core';
import { group, parse, words } from './amountText';
import { localize, toLatin, versionText } from './digits';
import { type DateNames, longDate, relativeDay, shortDate, timeText } from './jalaliText';

// Android v1.1 §8.1 table: [amount, Persian words, English words]
const TABLE: [number, string, string][] = [
  [999, "۹۹۹ تومان", "999 Toman"],
  [1_500, "۱ هزار و ۵۰۰ تومان", "1 thousand 500 Toman"],
  [650_000, "۶۵۰ هزار تومان", "650 thousand Toman"],
  [4_200_000, "۴ میلیون و ۲۰۰ هزار تومان", "4 million 200 thousand Toman"],
  [15_000_000, "۱۵ میلیون تومان", "15 million Toman"],
  [1_000_000_000, "۱ میلیارد تومان", "1 billion Toman"],
  [2_350_000_500, "۲ میلیارد و ۳۵۰ میلیون و ۵۰۰ تومان", "2 billion 350 million 500 Toman"],
  [999_999_999_999, "۹۹۹ میلیارد و ۹۹۹ میلیون و ۹۹۹ هزار و ۹۹۹ تومان", "999 billion 999 million 999 thousand 999 Toman"],
];

describe('words (Android v1.1 §8.1 table)', () => {
  it.each(TABLE)('%i', (n, faText, enText) => {
    expect(words(n, true)).toBe(faText);
    expect(words(n, false)).toBe(enText);
  });
  it('zero', () => {
    expect(words(0, false)).toBe('0 Toman');
  });
});

describe('group', () => {
  it('groups with U+066C / comma', () => {
    expect(group(50_350_000, true)).toBe(localize('50٬350٬000', true));
    expect(group(50_350_000, false)).toBe('50,350,000');
    expect(group(999, false)).toBe('999');
  });
});

describe('parse', () => {
  it('Latin, Persian, Arabic-Indic digits and separators', () => {
    expect(parse('12500000')).toBe(12_500_000);
    expect(parse('12,500,000')).toBe(12_500_000);
    expect(parse(group(12_500_000, true))).toBe(12_500_000);
    expect(parse('١٢٬٥٠٠')).toBe(12_500);
  });
  it('12 digits ok, 13 digits null, no digits null', () => {
    expect(parse('999999999999')).toBe(999_999_999_999);
    expect(parse('1000000000000')).toBeNull();
    expect(parse('')).toBeNull();
    expect(parse('abc')).toBeNull();
    expect(parse('-5')).toBeNull();
  });
});

describe('digits', () => {
  it('localize and toLatin round-trip', () => {
    expect(localize('08:30', true)).toBe('۰۸:۳۰');
    expect(localize('08:30', false)).toBe('08:30');
    expect(toLatin(localize('1405', true))).toBe('1405');
  });
  it('version text uses U+066B in Persian', () => {
    expect(versionText('1.4.0', true)).toBe('۱٫۴٫۰');
    expect(versionText('1.4.0', false)).toBe('1.4.0');
  });
});

const pick = (d: Record<string, string>, p: string, n: number): string[] =>
  Array.from({ length: n }, (_, i) => d[`${p}_${i}`]!);
const names = (d: Record<string, string>): DateNames => ({
  months: pick(d, 'jalali_months', 12),
  weekdays: pick(d, 'weekdays_long', 7),
  today: d.today!,
  tomorrow: d.tomorrow!,
});

describe('jalaliText', () => {
  const FA = names(fa);
  const EN = names(en);
  it('long date: 1405-07-25 is Saturday (Android v1.0 §12)', () => {
    const j = { year: 1405, month: 7, day: 25 };
    expect(longDate(j, EN, false)).toBe('Sat 25 Mehr 1405');
    expect(longDate(j, FA, true)).toBe(`${FA.weekdays[0]} ۲۵ ${FA.months[6]} ۱۴۰۵`);
  });
  it('Esfand 30 of a leap year (1403-12-30 is Thursday)', () => {
    const j = { year: 1403, month: 12, day: 30 };
    expect(longDate(j, EN, false)).toBe('Thu 30 Esfand 1403');
    expect(shortDate(j, FA, true)).toBe(`۳۰ ${FA.months[11]}`);
  });
  it('time is 24-hour two-digit', () => {
    expect(timeText(8, 30, false)).toBe('08:30');
    expect(timeText(21, 5, true)).toBe('۲۱:۰۵');
  });
  it('relative day', () => {
    expect(relativeDay(0, FA)).toBe(fa.today);
    expect(relativeDay(1, EN)).toBe('Tomorrow');
    expect(relativeDay(2, FA)).toBeNull();
    expect(relativeDay(-1, FA)).toBeNull();
  });
});
