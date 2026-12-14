import { setLanguage } from '../../i18n/t';
import { finance, reminder } from '../../../test/helpers/builders';
import { at } from '../../../test/helpers/useCaseDeps';
import { reminderWhen, snoozedText, subtitle, weekdaysText, whenText } from './cardText';

const Z = 'Asia/Tehran';
const now = at('1405-07-25 10:00');
beforeEach(() => setLanguage('fa'));

describe('Home card texts (boards 10, 16, 50)', () => {
  it('when: today, tomorrow, weekday + date, English digits', () => {
    expect(whenText(at('1405-07-25 08:00'), now, Z)).toBe('امروز، ۰۸:۰۰');
    expect(whenText(at('1405-07-26 08:00'), now, Z)).toBe('فردا، ۰۸:۰۰');
    expect(whenText(at('1405-07-30 10:00'), now, Z)).toBe('پنج‌شنبه ۳۰ مهر، ۱۰:۰۰');
    expect(whenText(at('1405-06-20 09:00'), now, Z)).toBe('جمعه ۲۰ شهریور، ۰۹:۰۰');
    setLanguage('en');
    expect(whenText(at('1405-07-25 08:00'), now, Z)).toBe('Today, 08:00');
  });

  it('subtitles: installment n of total, issued check, received check, rent', () => {
    const inst = finance({ category: 'INSTALLMENT', installmentTotal: 36, bank: 'بانک ملت' });
    expect(subtitle(inst, 12, 'MONTHLY')).toBe('قسط ۱۲ از ۳۶، بانک ملت');
    expect(subtitle(finance({ category: 'CHECK', checkDirection: 'ISSUED', bank: 'بانک سامان', checkNumber: '742118' }), 0, 'ONCE')).toBe('چک صادره، بانک سامان، ۷۴۲۱۱۸');
    expect(subtitle(finance({ category: 'CHECK', checkDirection: 'RECEIVED' }), 0, 'ONCE')).toBe('چک دریافتی');
    expect(subtitle(finance({ category: 'RENT' }), 0, 'MONTHLY')).toBe('اجاره · ماهانه');
  });

  it('weekly days in Saturday-first order; spent Once keeps its date; snackbar day word', () => {
    const w = reminder({ recurrence: { kind: 'WEEKLY', days: new Set([4, 0, 2] as const) } });
    expect(weekdaysText(w)).toBe('شنبه، دوشنبه، چهارشنبه');
    const once = reminder({ recurrence: { kind: 'ONCE', date: Math.floor(at('1405-08-10 00:00') / 86_400_000) }, time: { hour: 10, minute: 0 } });
    expect(reminderWhen(once, null, now, Z)).toContain('۱۰:۰۰');
    expect(snoozedText(at('1405-07-25 10:20'), now, Z)).toBe('تعویق تا ساعت ۱۰:۲۰');
    expect(snoozedText(at('1405-07-26 08:00'), now, Z)).toBe('تعویق تا فردا، ۰۸:۰۰');
  });
});
