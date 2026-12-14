import { at, show, TEHRAN } from '../../../test/helpers/useCaseDeps';
import { finance, reminder } from '../../../test/helpers/builders';
import { draftOf, newDraft, toReminder, validate } from './draft';
import { type FinanceDraft, blankFinance, digitsOf, financeDraftOf, financeOf, nextInstallment, noticeLine, offNeedsConfirm, validateFinance } from './finance';

const NOW = at('1405-07-25 10:00');
const fin = (over: Partial<FinanceDraft> = {}): FinanceDraft => ({ ...blankFinance(), on: true, amount: '4200000', ...over });
const inst = (total: string, paidBefore = '') => validateFinance(fin({ total, paidBefore }));
const check = (over: Partial<FinanceDraft>) => validateFinance(fin({ category: 'CHECK', ...over }));

describe('v1.1 §8.2 validation', () => {
  it('nothing is checked while «یادآور مالی» is off', () => {
    expect(validateFinance({ ...blankFinance(), total: 'x', sayadId: '1' })).toEqual([]);
  });
  it('amount 1 … 999,999,999,999 (Persian digits and separators accepted)', () => {
    for (const amount of ['', '0', '۰', 'abc', '1000000000000']) expect(validateFinance(fin({ amount }))).toEqual(['AMOUNT_REQUIRED']);
    for (const amount of ['1', '۴٬۲۰۰٬۰۰۰', '4,200,000', '999999999999']) expect(validateFinance(fin({ amount }))).toEqual([]);
  });
  it('installment total: empty or 1 … 999', () => {
    for (const t of ['', '1', '۳۶', '999']) expect(inst(t)).toEqual([]);
    for (const t of ['0', '1000', 'x']) expect(inst(t)).toEqual(['TOTAL_INVALID']);
  });
  it('paid before: 0 … total − 1 with a total, else 0 … 998', () => {
    expect(inst('36', '35')).toEqual([]);
    expect(inst('36', '۱۱')).toEqual([]);
    expect(inst('36', '36')).toEqual(['PAID_BEFORE_INVALID']);
    expect(inst('1', '0')).toEqual([]);
    expect(inst('1', '1')).toEqual(['PAID_BEFORE_INVALID']);
    expect(inst('', '998')).toEqual([]);
    expect(inst('', '999')).toEqual(['PAID_BEFORE_INVALID']);
    expect(inst('', 'x')).toEqual(['PAID_BEFORE_INVALID']);
    expect(inst('1000', '998')).toEqual(['TOTAL_INVALID']);
  });
  it('check number: empty or digits, at most 20', () => {
    for (const checkNumber of ['', '742118', '۷۴۲۱۱۸', '1'.repeat(20)]) expect(check({ checkNumber })).toEqual([]);
    for (const checkNumber of ['74-21', 'a1', '1'.repeat(21)]) expect(check({ checkNumber })).toEqual(['CHECK_NUMBER_DIGITS']);
  });
  it('Sayad ID: empty or exactly 16 digits (grouping spaces ignored)', () => {
    for (const sayadId of ['', '1234567890123456', '۱۲۳۴ ۵۶۷۸ ۹۰۱۲ ۳۴۵۶']) expect(check({ sayadId })).toEqual([]);
    for (const sayadId of ['123456789012345', '12345678901234567', '123456789012345x']) expect(check({ sayadId })).toEqual(['SAYAD_LENGTH']);
  });
  it('check direction defaults to ISSUED; other categories ignore installment and check fields', () => {
    expect(blankFinance().direction).toBe('ISSUED');
    expect(validateFinance(fin({ category: 'RENT', total: 'x', sayadId: '1' }))).toEqual([]);
    expect(validateFinance(fin({ category: 'INSTALLMENT', checkNumber: 'x' }))).toEqual([]);
  });
  it('board 68: empty amount and a 15-digit Sayad ID give both errors', () => {
    expect(check({ amount: '', sayadId: '123456789012345' })).toEqual(['AMOUNT_REQUIRED', 'SAYAD_LENGTH']);
  });
  it('validate() of the whole form includes the financial errors', () => {
    expect(validate({ ...newDraft(NOW, TEHRAN), title: 'قسط', fin: fin({ amount: '' }) }, NOW, TEHRAN)).toEqual(['AMOUNT_REQUIRED']);
  });
});

describe('form ↔ Finance', () => {
  it('stores Latin digits, empty total → null, empty paid before → 0, only the category fields', () => {
    expect(financeOf(fin({ amount: '۴٬۲۰۰٬۰۰۰', bank: ' ملت ', total: '', paidBefore: '', checkNumber: '9' }))).toEqual(
      finance({ category: 'INSTALLMENT', amount: 4_200_000, bank: 'ملت' }));
    expect(financeOf(fin({ category: 'CHECK', direction: 'RECEIVED', checkNumber: '۷۴۲۱۱۸', sayadId: '1234 5678 9012 3456', counterparty: 'علی', total: '5' }))).toEqual(
      finance({ category: 'CHECK', amount: 4_200_000, checkDirection: 'RECEIVED', checkNumber: '742118', sayadId: '1234567890123456', counterparty: 'علی' }));
    expect(financeOf(fin({ on: false }))).toBeNull();
  });
  it('hints are never values: a blank form has empty total and paid before; a saved 0 shows empty', () => {
    expect([blankFinance().total, blankFinance().paidBefore, blankFinance().amount]).toEqual(['', '', '']);
    const r = reminder({ finance: finance({ category: 'INSTALLMENT', amount: 50, installmentTotal: 36, installmentsPaidBefore: 0 }), preNoticeEnabled: false });
    expect(financeDraftOf(r)).toMatchObject({ on: true, amount: '50', total: '36', paidBefore: '', preNotice: false });
  });
  it('round-trips through the editor draft; switching off clears finance', () => {
    const r = reminder({ finance: finance({ category: 'INSTALLMENT', amount: 50, installmentTotal: 36, installmentsPaidBefore: 11, bank: 'ملت' }) });
    const d = draftOf(r, NOW, TEHRAN);
    expect(toReminder(d, r)).toEqual(r);
    expect(toReminder({ ...d, fin: { ...d.fin, on: false } }, r).finance).toBeNull();
  });
  it('digitsOf keeps Latin digits only, capped', () => {
    expect(digitsOf('۱۲a3 4', 3)).toBe('123');
  });
  it('V1: next installment = paid before + rows + 1, only with a total (board 166 «۱۲ از ۳۶»)', () => {
    expect(nextInstallment(fin({ total: '36', paidBefore: '11' }), 0)).toEqual({ n: 12, total: 36 });
    expect(nextInstallment(fin({ total: '36', paidBefore: '11' }), 3)).toEqual({ n: 15, total: 36 });
    expect(nextInstallment(fin({ total: '', paidBefore: '11' }), 0)).toBeNull();
  });
});

describe('day-before line states (v1.2 §7.2, boards 160–163)', () => {
  const line = (freq: 'MONTHLY' | 'DAILY' | 'ONCE', next: string, itemOn = true, masterOn = true) =>
    noticeLine(freq, at(next), itemOn, masterOn, NOW, TEHRAN);
  it('1 on: next 1 Aban 09:00 → Thursday 30 Mehr 09:00', () => {
    const l = line('MONTHLY', '1405-08-01 09:00');
    expect(l.kind).toBe('ON');
    expect(show('at' in l ? l.at : null)).toBe('1405-07-30 09:00');
  });
  it('2 off: same time, item switch off', () => expect(line('MONTHLY', '1405-08-01 09:00', false)).toEqual({ kind: 'OFF', at: at('1405-07-30 09:00') }));
  it('3 daily', () => expect(line('DAILY', '1405-07-26 08:00')).toEqual({ kind: 'DAILY' }));
  it('4 less than a day: due today 12:00, or no next ring', () => {
    expect(line('ONCE', '1405-07-25 12:00')).toEqual({ kind: 'LESS_THAN_DAY' });
    expect(line('ONCE', '1405-07-26 10:00')).toEqual({ kind: 'LESS_THAN_DAY' });
    expect(noticeLine('ONCE', null, true, true, NOW, TEHRAN)).toEqual({ kind: 'LESS_THAN_DAY' });
  });
  it('5 master off in Settings', () => expect(line('MONTHLY', '1405-08-01 09:00', true, false)).toEqual({ kind: 'MASTER_OFF' }));
});

describe('L12 confirm', () => {
  const fr = reminder({ finance: finance({}) });
  it('only for a saved financial reminder with UNPAID rows', () => {
    expect(offNeedsConfirm(fr, 1)).toBe(true);
    expect(offNeedsConfirm(fr, 0)).toBe(false);
    expect(offNeedsConfirm(reminder(), 2)).toBe(false);
    expect(offNeedsConfirm(null, 0)).toBe(false);
  });
});
