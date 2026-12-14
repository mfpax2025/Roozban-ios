/** Reminder row ↔ domain (Android v1.0 §7.1, v1.1 §3). Unknown frequency or category → null (skipped). */
import type { Finance } from '../domain/model/finance';
import type { Recurrence, Reminder, WeekDay } from '../domain/model/reminder';
import { CATEGORIES, DIRECTIONS, FREQUENCIES, int, num, oneOf, orNull, text } from './mappers';
import type { Row } from './migrations';

const flag = (b: boolean): number => (b ? 1 : 0);

/** bit0 = SAT … bit6 = FRI (Android v1.0 §7.1). */
export const maskOf = (days: ReadonlySet<WeekDay>): number => [...days].reduce<number>((m, d) => m | (1 << d), 0);
export const daysOf = (mask: number): ReadonlySet<WeekDay> =>
  new Set(([0, 1, 2, 3, 4, 5, 6] as const).filter((d) => mask & (1 << d)));

function recurrenceRow(r: Recurrence): Row {
  const date = r.kind === 'ONCE' ? r.date : r.kind === 'DAILY' ? r.startDate : null;
  return {
    frequency: r.kind,
    startEpochDay: date,
    weekDaysMask: r.kind === 'WEEKLY' ? maskOf(r.days) : 0,
    dayOfMonth: r.kind === 'MONTHLY' ? r.dayOfMonth : null,
  };
}

function recurrenceOf(row: Row): Recurrence | null {
  const start = num(row.startEpochDay);
  const dom = num(row.dayOfMonth);
  switch (oneOf(row.frequency, FREQUENCIES)) {
    case 'ONCE': return start === null ? null : { kind: 'ONCE', date: start };
    case 'DAILY': return start === null ? null : { kind: 'DAILY', startDate: start };
    case 'WEEKLY': return { kind: 'WEEKLY', days: daysOf(int(row.weekDaysMask)) };
    case 'MONTHLY': return dom === null ? null : { kind: 'MONTHLY', dayOfMonth: dom };
    default: return null;
  }
}

function financeRow(f: Finance | null): Row {
  return {
    category: f?.category ?? null, amount: f?.amount ?? null, bank: orNull(f?.bank ?? ''),
    installmentTotal: f?.installmentTotal ?? null, installmentsPaidBefore: f?.installmentsPaidBefore ?? 0,
    checkDirection: f?.checkDirection ?? null, checkNumber: orNull(f?.checkNumber ?? ''),
    sayadId: orNull(f?.sayadId ?? ''), counterparty: orNull(f?.counterparty ?? ''),
  };
}

function financeOf(row: Row): Finance | null {
  const category = oneOf(row.category, CATEGORIES);
  if (category === null) return null;
  return {
    category, amount: int(row.amount), bank: text(row.bank), installmentTotal: num(row.installmentTotal),
    installmentsPaidBefore: int(row.installmentsPaidBefore),
    checkDirection: oneOf(row.checkDirection, DIRECTIONS), checkNumber: text(row.checkNumber),
    sayadId: text(row.sayadId), counterparty: text(row.counterparty),
  };
}

export function reminderRow(r: Reminder): Row {
  return {
    title: r.title, description: r.description, hour: r.time.hour, minute: r.time.minute,
    ...recurrenceRow(r.recurrence),
    enabled: flag(r.enabled), nextTriggerAt: r.nextTriggerAt, snoozedUntil: r.snoozedUntil,
    soundEnabled: flag(r.soundEnabled), preNoticeEnabled: flag(r.preNoticeEnabled),
    ...financeRow(r.finance),
    preNoticeSentFor: r.preNoticeSentFor, completedAt: r.completedAt,
    createdAt: r.createdAt, updatedAt: r.updatedAt,
  };
}

export function reminderOf(row: Row): Reminder | null {
  const recurrence = recurrenceOf(row);
  if (recurrence === null || (row.category !== null && financeOf(row) === null)) return null;
  return {
    id: int(row.id), title: text(row.title), description: text(row.description),
    time: { hour: int(row.hour), minute: int(row.minute) }, recurrence,
    enabled: row.enabled === 1, nextTriggerAt: num(row.nextTriggerAt), snoozedUntil: num(row.snoozedUntil),
    soundEnabled: row.soundEnabled === 1, preNoticeEnabled: row.preNoticeEnabled === 1,
    finance: financeOf(row), preNoticeSentFor: num(row.preNoticeSentFor), completedAt: num(row.completedAt),
    createdAt: int(row.createdAt), updatedAt: int(row.updatedAt),
  };
}
