/** Occurrences.between (Android v1.1 §6.1): every occurrence in [from, to], at most 62. */
import type { LocalTime, Recurrence } from '../model/reminder';
import { nextOccurrence } from './nextOccurrence';

export const MAX_OCCURRENCES = 62;

export function occurrencesBetween(rule: Recurrence, time: LocalTime, from: number, to: number, zone: string): number[] {
  const result: number[] = [];
  let t = nextOccurrence(rule, time, from - 60_000, zone);
  while (t !== null && t <= to && result.length < MAX_OCCURRENCES) {
    result.push(t);
    t = nextOccurrence(rule, time, t, zone);
  }
  return result;
}
