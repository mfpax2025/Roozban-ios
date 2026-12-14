import { at, TEHRAN } from '../../../test/helpers/useCaseDeps';
import { setLanguage } from '../../i18n/t';
import { dayOfMonthLabel, errorText, nextRingValue } from './editorText';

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
  });
});
