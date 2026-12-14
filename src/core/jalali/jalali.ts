/**
 * Jalali (Solar Hijri) calendar — a port of jalaali-js (Borkowski), Android v1.0 §5.
 * Valid for Jalali years 1–3177. Integer math only: every division truncates toward zero.
 */

/** month 1..12 */
export interface JalaliDate {
  readonly year: number;
  readonly month: number;
  readonly day: number;
}

/** Proleptic Gregorian date; month 1..12. */
export interface GregorianDate {
  readonly year: number;
  readonly month: number;
  readonly day: number;
}

/** Ordinal 0 = Saturday (Android v1.0 §5.2). Friday is the weekend day. */
export const WEEK_DAY = { SAT: 0, SUN: 1, MON: 2, TUE: 3, WED: 4, THU: 5, FRI: 6 } as const;
export type WeekDay = (typeof WEEK_DAY)[keyof typeof WEEK_DAY];

const MIN_YEAR = 1;
const MAX_YEAR = 3177;

const BREAKS: readonly number[] = [
  -61, 9, 38, 199, 426, 686, 756, 818, 1111, 1181, 1210, 1635, 2060, 2097, 2192, 2262, 2324, 2394,
  2456, 3178,
];

function div(a: number, b: number): number {
  return Math.trunc(a / b);
}

function mod(a: number, b: number): number {
  return a - Math.trunc(a / b) * b;
}

interface JalCal {
  /** Years since the last leap year (0 = leap). */
  leap: number;
  gy: number;
  /** Day of March (Gregorian year gy) on which 1 Farvardin falls. */
  march: number;
}

function jalCal(jy: number): JalCal {
  if (!Number.isInteger(jy) || jy < BREAKS[0]! || jy >= BREAKS[BREAKS.length - 1]!) {
    throw new RangeError(`Invalid Jalali year ${jy}`);
  }
  const gy = jy + 621;
  let leapJ = -14;
  let jp = BREAKS[0]!;
  let jump = 0;
  for (let i = 1; i < BREAKS.length; i += 1) {
    const jm = BREAKS[i]!;
    jump = jm - jp;
    if (jy < jm) break;
    leapJ = leapJ + div(jump, 33) * 8 + div(mod(jump, 33), 4);
    jp = jm;
  }
  let n = jy - jp;

  leapJ = leapJ + div(n, 33) * 8 + div(mod(n, 33) + 3, 4);
  if (mod(jump, 33) === 4 && jump - n === 4) leapJ += 1;

  const leapG = div(gy, 4) - div((div(gy, 100) + 1) * 3, 4) - 150;
  const march = 20 + leapJ - leapG;

  if (jump - n < 6) n = n - jump + div(jump + 4, 33) * 33;
  let leap = mod(mod(n + 1, 33) - 1, 4);
  if (leap === -1) leap = 4;

  return { leap, gy, march };
}

/** Gregorian date → Julian Day Number. */
function g2d(gy: number, gm: number, gd: number): number {
  const d =
    div((gy + div(gm - 8, 6) + 100100) * 1461, 4) +
    div(153 * mod(gm + 9, 12) + 2, 5) +
    gd -
    34840408;
  return d - div(div(gy + 100100 + div(gm - 8, 6), 100) * 3, 4) + 752;
}

/** Julian Day Number → Gregorian date. */
function d2g(jdn: number): GregorianDate {
  let j = 4 * jdn + 139361631;
  j = j + div(div(4 * jdn + 183187720, 146097) * 3, 4) * 4 - 3908;
  const i = div(mod(j, 1461), 4) * 5 + 308;
  const day = div(mod(i, 153), 5) + 1;
  const month = mod(div(i, 153), 12) + 1;
  const year = div(j, 1461) - 100100 + div(8 - month, 6);
  return { year, month, day };
}

/** Jalali date → Julian Day Number. */
function j2d(jy: number, jm: number, jd: number): number {
  const r = jalCal(jy);
  return g2d(r.gy, 3, r.march) + (jm - 1) * 31 - div(jm, 7) * (jm - 7) + jd - 1;
}

/** Julian Day Number → Jalali date. */
function d2j(jdn: number): JalaliDate {
  const gy = d2g(jdn).year;
  let jy = gy - 621;
  const r = jalCal(jy);
  let k = jdn - g2d(gy, 3, r.march);
  if (k >= 0) {
    if (k <= 185) return { year: jy, month: 1 + div(k, 31), day: mod(k, 31) + 1 };
    k -= 186;
  } else {
    jy -= 1;
    k += 179;
    if (r.leap === 1) k += 1;
  }
  return { year: jy, month: 7 + div(k, 30), day: mod(k, 30) + 1 };
}

function isGregorianValid(g: GregorianDate): boolean {
  if (![g.year, g.month, g.day].every(Number.isInteger) || g.month < 1 || g.month > 12) return false;
  const back = d2g(g2d(g.year, g.month, g.day));
  return back.year === g.year && back.month === g.month && back.day === g.day;
}

export function isLeap(year: number): boolean {
  return jalCal(year).leap === 0;
}

/** 31 (months 1–6), 30 (7–11), 29 or 30 (12). */
export function monthLength(year: number, month: number): number {
  if (month <= 6) return 31;
  if (month <= 11) return 30;
  return isLeap(year) ? 30 : 29;
}

export function isValid(j: JalaliDate): boolean {
  if (![j.year, j.month, j.day].every(Number.isInteger)) return false;
  if (j.year < MIN_YEAR || j.year > MAX_YEAR || j.month < 1 || j.month > 12) return false;
  return j.day >= 1 && j.day <= monthLength(j.year, j.month);
}

/** Throws RangeError for an invalid Gregorian date or one outside Jalali years 1–3177. */
export function fromGregorian(g: GregorianDate): JalaliDate {
  if (!isGregorianValid(g)) {
    throw new RangeError(`Invalid Gregorian date ${g.year}-${g.month}-${g.day}`);
  }
  const j = d2j(g2d(g.year, g.month, g.day));
  if (j.year < MIN_YEAR || j.year > MAX_YEAR) {
    throw new RangeError(`Gregorian date ${g.year}-${g.month}-${g.day} is outside Jalali 1–3177`);
  }
  return j;
}

/** Throws RangeError if `j` is not a valid Jalali date. */
export function toGregorian(j: JalaliDate): GregorianDate {
  if (!isValid(j)) throw new RangeError(`Invalid Jalali date ${j.year}-${j.month}-${j.day}`);
  return d2g(j2d(j.year, j.month, j.day));
}

/** Weekday of a Gregorian date, Saturday = 0. */
export function dayOfWeek(g: GregorianDate): WeekDay {
  if (!isGregorianValid(g)) {
    throw new RangeError(`Invalid Gregorian date ${g.year}-${g.month}-${g.day}`);
  }
  // JDN mod 7: 0 = Monday, so +2 makes Saturday 0.
  return mod(g2d(g.year, g.month, g.day) + 2, 7) as WeekDay;
}
