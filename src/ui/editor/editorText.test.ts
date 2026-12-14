import { at, TEHRAN } from '../../../test/helpers/useCaseDeps';
import { setLanguage } from '../../i18n/t';
import { dayOfMonthLabel, errorText, nextRingValue, noticeText } from './editorText';

describe('editor texts', () => {
  afterEach(() => setLanguage('fa'));
  it('LD01: day 31 is «آخرین روز هر ماه» in both languages, other days unchanged', () => {
    expect(dayOfMonthLabel(31)).toBe('آخرین روز هر ماه');
    expect(dayOfMonthLabel(1)).toBe('روز ۱ هر ماه');
    setLanguage('en');
    expect(dayOfMonthLabel(31)).toBe('Last day of each month');
    expect(dayOfMonthLabel(15)).toBe('Day 15 of every month');
  });
  it('next ring value matches boards 20 and 227', () => {
    expect(nextRingValue(at('1405-08-10 10:00'), TEHRAN)).toBe('یکشنبه ۱۰ آبان ۱۴۰۵، ساعت ۱۰:۰۰');
    expect(nextRingValue(at('1405-08-12 08:00'), TEHRAN)).toBe('سه‌شنبه ۱۲ آبان ۱۴۰۵، ساعت ۰۸:۰۰');
    expect(nextRingValue(null, TEHRAN)).toBe('هنوز زمانی مشخص نشده');
    setLanguage('en');
    expect(nextRingValue(at('1405-08-12 08:00'), TEHRAN)).toBe('Tue 12 Aban 1405, at 08:00');
  });
  it('error messages', () => {
    expect(errorText('TITLE_REQUIRED')).toBe('عنوان یادآور را وارد کنید');
    expect(errorText('AMOUNT_REQUIRED')).toBe('مبلغ را وارد کنید');
    expect(errorText('SAYAD_LENGTH')).toBe('شناسهٔ صیادی باید ۱۶ رقم باشد');
    expect(errorText('PAID_BEFORE_INVALID')).toBe('تعداد پرداخت‌شده باید کمتر از تعداد کل باشد');
  });
  it('day-before line texts (board 162)', () => {
    const on = { kind: 'ON', at: at('1405-07-30 09:00') } as const;
    expect(noticeText(on, TEHRAN)).toBe('پنج‌شنبه ۳۰ مهر، ۰۹:۰۰');
    expect(noticeText({ ...on, kind: 'OFF' }, TEHRAN)).toBe('خاموش — پنج‌شنبه ۳۰ مهر، ۰۹:۰۰');
    expect(noticeText({ kind: 'DAILY' }, TEHRAN)).toBe('ندارد — یادآور روزانه');
    expect(noticeText({ kind: 'LESS_THAN_DAY' }, TEHRAN)).toBe('ندارد — کمتر از یک روز تا سررسید');
    expect(noticeText({ kind: 'MASTER_OFF' }, TEHRAN)).toBe('در تنظیمات خاموش است');
    setLanguage('en');
    expect(noticeText({ ...on, kind: 'OFF' }, TEHRAN)).toBe('Off — Thu 30 Mehr, 09:00');
  });
});
