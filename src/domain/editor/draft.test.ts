import type { WeekDay } from '../../core/jalali/jalali';
import { at, jd, show, TEHRAN } from '../../../test/helpers/useCaseDeps';
import { reminder } from '../../../test/helpers/builders';
import { type EditorDraft, draftOf, newDraft, nextRing, toReminder, validate } from './draft';

const NOW = at('1405-08-11 10:00');
const base = (over: Partial<EditorDraft> = {}): EditorDraft => ({ ...newDraft(NOW, TEHRAN), title: 'اجاره', ...over });
const monthly = (dayOfMonth: number, time = { hour: 9, minute: 0 }) => base({ frequency: 'MONTHLY', dayOfMonth, time });

describe('newDraft', () => {
  it('is a Once at the next whole hour, today, with the weekday of today ticked', () => {
    const d = newDraft(NOW, TEHRAN);
    expect([d.frequency, d.date, d.time, d.sound]).toEqual(['ONCE', jd('1405-08-11'), { hour: 11, minute: 0 }, true]);
    expect([...d.days]).toEqual([2]); // Monday
  });
  it('rolls to tomorrow after 23:00', () => {
    expect(newDraft(at('1405-08-11 23:30'), TEHRAN).date).toBe(jd('1405-08-12'));
  });
});

describe('validate', () => {
  it('title is required and trimmed, max 60', () => {
    expect(validate(base({ title: '   ' }), NOW, TEHRAN)).toEqual(['TITLE_REQUIRED']);
    expect(validate(base({ title: 'x'.repeat(61) }), NOW, TEHRAN)).toEqual(['TITLE_TOO_LONG']);
    expect(validate(base({ title: ` ${'x'.repeat(60)} ` }), NOW, TEHRAN)).toEqual([]);
  });
  it('description max 500', () => {
    expect(validate(base({ description: 'x'.repeat(501) }), NOW, TEHRAN)).toEqual(['DESCRIPTION_TOO_LONG']);
  });
  it('weekly needs a day', () => {
    expect(validate(base({ frequency: 'WEEKLY', days: new Set() }), NOW, TEHRAN)).toEqual(['WEEKLY_NO_DAY']);
    expect(validate(base({ frequency: 'WEEKLY', days: new Set([0]) }), NOW, TEHRAN)).toEqual([]);
  });
  it('monthly day must be 1..31', () => {
    expect(validate(monthly(0), NOW, TEHRAN)).toEqual(['DAY_INVALID']);
    expect(validate(monthly(32), NOW, TEHRAN)).toEqual(['DAY_INVALID']);
  });
  it('a Once in the past is refused, unless financial', () => {
    const past = base({ date: jd('1405-08-11'), time: { hour: 9, minute: 0 } });
    expect(validate(past, NOW, TEHRAN)).toEqual(['ONCE_IN_PAST']);
    expect(validate(past, NOW, TEHRAN, true)).toEqual([]);
    expect(validate({ ...past, time: { hour: 10, minute: 1 } }, NOW, TEHRAN)).toEqual([]);
  });
});

describe('next ring preview (LD02–LD06)', () => {
  const ring = (day: number, now: string) => show(nextRing(monthly(day), at(now), TEHRAN));
  it('LD02 1405-08-11 10:00 → 1405-08-30 09:00', () => expect(ring(31, '1405-08-11 10:00')).toBe('1405-08-30 09:00'));
  it('LD03 1405-08-30 10:00 → 1405-09-30 09:00', () => expect(ring(31, '1405-08-30 10:00')).toBe('1405-09-30 09:00'));
  it('LD04 1405-12-01 09:00 → 1405-12-29 09:00', () => expect(ring(31, '1405-12-01 09:00')).toBe('1405-12-29 09:00'));
  it('LD05 1408-12-01 09:00 → 1408-12-30 09:00', () => expect(ring(31, '1408-12-01 09:00')).toBe('1408-12-30 09:00'));
  it('LD06 1405-06-20 09:00 → 1405-06-31 09:00', () => expect(ring(31, '1405-06-20 09:00')).toBe('1405-06-31 09:00'));
  it('once, daily and weekly previews', () => {
    expect(show(nextRing(base({ date: jd('1405-08-12') }), NOW, TEHRAN))).toBe('1405-08-12 11:00');
    expect(show(nextRing(base({ frequency: 'DAILY', date: jd('1405-08-01'), time: { hour: 8, minute: 0 } }), NOW, TEHRAN))).toBe('1405-08-12 08:00');
    expect(show(nextRing(base({ frequency: 'WEEKLY', days: new Set([0]), time: { hour: 18, minute: 30 } }), NOW, TEHRAN))).toBe('1405-08-16 18:30');
  });
});

describe('draftOf / toReminder', () => {
  it('round-trips each frequency and keeps the fields the form does not edit', () => {
    const rules = [
      { kind: 'ONCE', date: jd('1405-08-20') }, { kind: 'DAILY', startDate: jd('1405-08-15') },
      { kind: 'WEEKLY', days: new Set<WeekDay>([0, 2]) }, { kind: 'MONTHLY', dayOfMonth: 31 },
    ] as const;
    for (const recurrence of rules) {
      const r = reminder({ id: 5, title: 'x', recurrence, soundEnabled: false, snoozedUntil: 99 });
      const out = toReminder(draftOf(r, NOW, TEHRAN), r);
      expect(out).toEqual({ ...r, title: 'x' });
    }
  });
  it('a new reminder has id 0, is enabled, with the trimmed title', () => {
    const r = toReminder(base({ title: '  قبض  ' }), null);
    expect([r.id, r.title, r.enabled, r.soundEnabled, r.finance]).toEqual([0, 'قبض', true, true, null]);
  });
});
