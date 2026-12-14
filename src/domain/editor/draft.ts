/** Editor form state and its pure rules (Android v1.0 §10.2, C4, v1.4 §5): validation, next ring, mapping to Reminder. */
import { jalaliOf, toLocal, weekDayOf } from '../../core/zone';
import type { WeekDay } from '../../core/jalali/jalali';
import type { Frequency, LocalTime, Recurrence, Reminder } from '../model/reminder';
import { nextOccurrence } from '../schedule/nextOccurrence';
import { type FinanceDraft, type FinanceError, blankFinance, financeDraftOf, financeOf, validateFinance } from './finance';

export const TITLE_MAX = 60;
export const DESCRIPTION_MAX = 500;
export const LAST_DAY = 31; // «آخرین روز ماه» is stored as 31

export interface EditorDraft {
  title: string; description: string; frequency: Frequency;
  date: number; // local epoch day: the Once date, or the Daily start date (Weekly/Monthly have none, C4)
  days: ReadonlySet<WeekDay>; dayOfMonth: number; time: LocalTime; sound: boolean;
  fin: FinanceDraft;
}
export type EditorError = 'TITLE_REQUIRED' | 'TITLE_TOO_LONG' | 'DESCRIPTION_TOO_LONG' | 'WEEKLY_NO_DAY' | 'DAY_INVALID' | 'ONCE_IN_PAST' | FinanceError;

/** Blank form: Once, today at the next whole hour (always in the future). */
export function newDraft(now: number, zone: string): EditorDraft {
  const l = toLocal(now + 3_600_000, zone);
  return {
    title: '', description: '', frequency: 'ONCE', date: l.epochDay, days: new Set<WeekDay>([weekDayOf(toLocal(now, zone).epochDay)]),
    dayOfMonth: jalaliOf(l.epochDay).day, time: { hour: l.hour, minute: 0 }, sound: true, fin: blankFinance(),
  };
}

export function draftOf(r: Reminder, now: number, zone: string): EditorDraft {
  const base = newDraft(now, zone);
  const rule = r.recurrence;
  return {
    ...base, title: r.title, description: r.description, frequency: rule.kind, time: r.time, sound: r.soundEnabled,
    date: rule.kind === 'ONCE' ? rule.date : rule.kind === 'DAILY' ? rule.startDate : base.date,
    days: rule.kind === 'WEEKLY' ? rule.days : base.days, dayOfMonth: rule.kind === 'MONTHLY' ? rule.dayOfMonth : base.dayOfMonth, fin: financeDraftOf(r),
  };
}

export function recurrenceOf(d: EditorDraft): Recurrence {
  switch (d.frequency) {
    case 'ONCE': return { kind: 'ONCE', date: d.date };
    case 'DAILY': return { kind: 'DAILY', startDate: d.date };
    case 'WEEKLY': return { kind: 'WEEKLY', days: d.days };
    case 'MONTHLY': return { kind: 'MONTHLY', dayOfMonth: d.dayOfMonth };
  }
}

/** The «زنگ بعدی» time; null = none (a Once in the past). */
export const nextRing = (d: EditorDraft, now: number, zone: string): number | null => nextOccurrence(recurrenceOf(d), d.time, now, zone);

/** A financial Once in the past is allowed (the use case saves it disabled with its due row). */
export function validate(d: EditorDraft, now: number, zone: string, financial = d.fin.on): EditorError[] {
  const errors: EditorError[] = [];
  const title = d.title.trim();
  if (title === '') errors.push('TITLE_REQUIRED');
  else if (title.length > TITLE_MAX) errors.push('TITLE_TOO_LONG');
  if (d.description.length > DESCRIPTION_MAX) errors.push('DESCRIPTION_TOO_LONG');
  if (d.frequency === 'WEEKLY' && d.days.size === 0) errors.push('WEEKLY_NO_DAY');
  if (d.frequency === 'MONTHLY' && !(Number.isInteger(d.dayOfMonth) && d.dayOfMonth >= 1 && d.dayOfMonth <= LAST_DAY)) errors.push('DAY_INVALID');
  if (d.frequency === 'ONCE' && !financial && nextRing(d, now, zone) === null) errors.push('ONCE_IN_PAST');
  return [...errors, ...validateFinance(d.fin)];
}

/** Form → record for SaveReminder; state fields come from `base`. Financial off keeps the stored day-before flag. */
export function toReminder(d: EditorDraft, base: Reminder | null): Reminder {
  return {
    id: 0, enabled: true, nextTriggerAt: null, snoozedUntil: null,
    preNoticeSentFor: null, completedAt: null, createdAt: 0, updatedAt: 0, ...base,
    title: d.title.trim(), description: d.description, time: d.time, recurrence: recurrenceOf(d), soundEnabled: d.sound,
    finance: financeOf(d.fin), preNoticeEnabled: d.fin.on ? d.fin.preNotice : (base?.preNoticeEnabled ?? false),
  };
}

