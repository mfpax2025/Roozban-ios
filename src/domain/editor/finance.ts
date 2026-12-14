/** Editor financial section, pure (Android v1.1 §8.2, V1, L12; v1.2 §7.2–§7.3). Fields hold the raw text. */
import { parse, MAX_AMOUNT } from '../../core/format/amountText';
import { toLatin } from '../../core/format/digits';
import type { CheckDirection, Finance, FinCategory } from '../model/finance';
import type { Frequency, Reminder } from '../model/reminder';
import { noticeTime } from '../finance/preNoticeRule';

export const INSTALLMENTS_MAX = 999;
export const CHECK_NUMBER_MAX = 20;
export const SAYAD_LENGTH = 16;

export interface FinanceDraft {
  on: boolean; category: FinCategory; amount: string; bank: string;
  total: string; paidBefore: string; // empty = none / 0; hints are placeholders, never values (W6)
  direction: CheckDirection; checkNumber: string; sayadId: string; counterparty: string;
  preNotice: boolean; // per-item day-before switch, on by default
}
export type FinanceError = 'AMOUNT_REQUIRED' | 'TOTAL_INVALID' | 'PAID_BEFORE_INVALID' | 'CHECK_NUMBER_DIGITS' | 'SAYAD_LENGTH';

export const blankFinance = (): FinanceDraft => ({
  on: false, category: 'INSTALLMENT', amount: '', bank: '', total: '', paidBefore: '',
  direction: 'ISSUED', checkNumber: '', sayadId: '', counterparty: '', preNotice: true,
});

export function financeDraftOf(r: Reminder): FinanceDraft {
  const f = r.finance;
  if (!f) return blankFinance();
  return {
    on: true, category: f.category, amount: String(f.amount), bank: f.bank,
    total: f.installmentTotal === null ? '' : String(f.installmentTotal),
    paidBefore: f.installmentsPaidBefore === 0 ? '' : String(f.installmentsPaidBefore),
    direction: f.checkDirection ?? 'ISSUED', checkNumber: f.checkNumber, sayadId: f.sayadId, counterparty: f.counterparty,
    preNotice: r.preNoticeEnabled,
  };
}

/** Latin digits only (Persian digits converted, everything else dropped), at most `max` of them. */
export const digitsOf = (text: string, max: number): string => toLatin(text).replace(/[^0-9]/g, '').slice(0, max);

const count = (text: string): number | null => (text.trim() === '' ? null : parse(text));
const inRange = (n: number | null, min: number, max: number): n is number => n !== null && n >= min && n <= max;

/** Installment total: null when empty; NaN when invalid. */
function totalOf(f: FinanceDraft): number | null {
  const n = count(f.total);
  return f.total.trim() === '' ? null : inRange(n, 1, INSTALLMENTS_MAX) ? n : NaN;
}

/** v1.1 §8.2, only for the fields of the chosen category; nothing when the switch is off. */
export function validateFinance(f: FinanceDraft): FinanceError[] {
  if (!f.on) return [];
  const errors: FinanceError[] = [];
  if (!inRange(parse(f.amount), 1, MAX_AMOUNT)) errors.push('AMOUNT_REQUIRED');
  if (f.category === 'INSTALLMENT') {
    const total = totalOf(f);
    if (Number.isNaN(total)) errors.push('TOTAL_INVALID');
    const paid = f.paidBefore.trim() === '' ? 0 : count(f.paidBefore);
    const top = total === null || Number.isNaN(total) ? INSTALLMENTS_MAX - 1 : total - 1;
    if (!inRange(paid, 0, top)) errors.push('PAID_BEFORE_INVALID');
  }
  if (f.category === 'CHECK') {
    if (!new RegExp(`^[0-9]{0,${CHECK_NUMBER_MAX}}$`).test(toLatin(f.checkNumber.trim()))) errors.push('CHECK_NUMBER_DIGITS');
    const sayad = toLatin(f.sayadId).replace(/\s/g, '');
    if (sayad !== '' && !new RegExp(`^[0-9]{${SAYAD_LENGTH}}$`).test(sayad)) errors.push('SAYAD_LENGTH');
  }
  return errors;
}

/** Form → Finance (call after validation); null when the switch is off. Identifiers stored as Latin digits. */
export function financeOf(f: FinanceDraft): Finance | null {
  if (!f.on) return null;
  const inst = f.category === 'INSTALLMENT';
  const check = f.category === 'CHECK';
  const total = inst ? totalOf(f) : null;
  return {
    category: f.category, amount: parse(f.amount) ?? 0, bank: inst || check ? f.bank.trim() : '',
    installmentTotal: total === null || Number.isNaN(total) ? null : total,
    installmentsPaidBefore: inst ? (count(f.paidBefore) ?? 0) : 0,
    checkDirection: check ? f.direction : null,
    checkNumber: check ? toLatin(f.checkNumber.trim()) : '', sayadId: check ? toLatin(f.sayadId).replace(/\s/g, '') : '',
    counterparty: check ? f.counterparty.trim() : '',
  };
}

/** «قسط بعدی: n از N» = paid-before + rows + 1 (V1, L03); null without a valid total. */
export function nextInstallment(f: FinanceDraft, rows: number): { n: number; total: number } | null {
  const total = totalOf(f);
  const paid = count(f.paidBefore) ?? 0;
  return total === null || Number.isNaN(total) ? null : { n: paid + rows + 1, total };
}

/** The five day-before line states (v1.2 §7.2, boards 160–163). `at` = notice time for ON / OFF. */
export type NoticeLine =
  | { readonly kind: 'ON' | 'OFF'; readonly at: number }
  | { readonly kind: 'DAILY' | 'LESS_THAN_DAY' | 'MASTER_OFF' };

export function noticeLine(frequency: Frequency, nextRingAt: number | null, itemOn: boolean, masterOn: boolean, now: number, zone: string): NoticeLine {
  if (frequency === 'DAILY') return { kind: 'DAILY' };
  if (!masterOn) return { kind: 'MASTER_OFF' };
  const at = nextRingAt === null ? null : noticeTime(nextRingAt, zone);
  if (at === null || at <= now) return { kind: 'LESS_THAN_DAY' };
  return { kind: itemOn ? 'ON' : 'OFF', at };
}

/** L12: turning a saved financial reminder off asks first, only when it has UNPAID rows. */
export const offNeedsConfirm = (base: Reminder | null, unpaidRows: number): boolean => base?.finance != null && unpaidRows > 0;
