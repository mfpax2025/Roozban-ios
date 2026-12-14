/** Fixture G — Android v1.4 §12 design sample (now 1405-08-11 10:00 Asia/Tehran). PAID rows, archive only. */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { CheckDirection, FinCategory, Payment } from '../../src/domain/model/finance';
import { payment } from '../helpers/builders';
import { at, jd } from '../helpers/useCaseDeps';

export const NOW_G = '1405-08-11 10:00';

type G = [string, FinCategory, CheckDirection | null, string, string, number, number | null, number | null];
const ROWS: G[] = [
  ['قسط وام رسالت', 'INSTALLMENT', null, '1405-08-11 09:00', '1405-08-11 10:00', 11_900_000, 3, 10],
  ['اجاره خانه', 'RENT', null, '1405-08-01 09:00', '1405-08-01 09:30', 15_000_000, null, null],
  ['چک آقای رضایی', 'CHECK', 'RECEIVED', '1405-08-05 10:00', '1405-08-05 11:00', 18_000_000, null, null],
  ['قسط بانک ملت', 'INSTALLMENT', null, '1405-07-30 10:00', '1405-07-30 10:15', 4_200_000, 12, 36],
  ['اجاره خانه', 'RENT', null, '1405-07-01 09:00', '1405-07-02 11:00', 15_000_000, null, null],
];

/** G1–G5 as PAID payment rows (ids 1–5). */
export const fixtureG = (): Payment[] =>
  ROWS.map(([title, category, checkDirection, due, paid, amount, installmentNumber, installmentTotal], i) =>
    payment({
      id: i + 1, reminderId: 100 + i, title, category, checkDirection, amount, installmentNumber, installmentTotal,
      dueAt: at(due), dueEpochDay: jd(due.split(' ')[0]!), status: 'PAID', paidAt: at(paid),
    }));

/** A fenced share-text block of the Android docs, copied verbatim (never retyped). */
export function androidShareText(file: string, marker: string): string {
  const doc = readFileSync(join(__dirname, '../../docs/android', file), 'utf8').replace(/\r\n/g, '\n');
  return doc.split(marker)[1]!.split('```')[1]!.replace(/^[a-z]*\n/, '').replace(/\n$/, '');
}
