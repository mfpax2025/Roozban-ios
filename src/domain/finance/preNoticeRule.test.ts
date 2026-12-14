/**
 * @jest-environment node
 */
import { toLocal, weekDayOf } from '../../core/zone';
import { NOW_F, seedFixtureF } from '../../../test/fixtures/fixtureF';
import { finance, reminder } from '../../../test/helpers/builders';
import { TEHRAN, at, jd, show, useCaseDeps as makeDeps } from '../../../test/helpers/useCaseDeps';
import { WEEK_DAY, type Reminder } from '../model/reminder';
import { catchUpNotice, preNotice } from './preNoticeRule';

const now = at(NOW_F);
const fin = finance({ category: 'GENERAL', amount: 100_000 });

async function fixture() {
  const { d } = await makeDeps(NOW_F);
  const ids = await seedFixtureF(d);
  return async (ref: keyof typeof ids.r) => (await d.repos.reminders.get(ids.r[ref]))!;
}
const noticeOf = (r: Reminder, t = now, master = true) => preNotice(r, master, t, TEHRAN);
const day = (t: number) => weekDayOf(toLocal(t, TEHRAN).epochDay);

describe('preNotice PN01–PN09, PN11–PN15 (Android v1.1 §5.3, v1.2 §7.2; now 1405-07-25 10:00)', () => {
  it('PN01: R1, next 1405-08-01 09:00 → 1405-07-30 09:00 (Thu), expense wording', async () => {
    const n = noticeOf(await (await fixture())('R1'))!;
    expect(show(n.at)).toBe('1405-07-30 09:00');
    expect(day(n.at)).toBe(WEEK_DAY.THU);
    expect(n).toMatchObject({ dueAt: at('1405-08-01 09:00'), received: false });
  });

  it('PN02: R2, next 1405-07-30 10:00 → 1405-07-29 10:00 (Wed)', async () => {
    const n = noticeOf(await (await fixture())('R2'))!;
    expect(show(n.at)).toBe('1405-07-29 10:00');
    expect(day(n.at)).toBe(WEEK_DAY.WED);
  });

  it('PN03: R5, next today 12:00 → none (1405-07-24 12:00 is past)', async () => {
    expect(noticeOf(await (await fixture())('R5'))).toBeNull();
  });

  it('PN04: Daily financial 21:00 → none', () => {
    const daily = reminder({ finance: fin, time: { hour: 21, minute: 0 }, recurrence: { kind: 'DAILY', startDate: jd('1405-07-01') },
      nextTriggerAt: at('1405-07-27 21:00') });
    expect(noticeOf(daily)).toBeNull();
  });

  it('PN05: R6, next 1405-08-05 10:00 → 1405-08-04 10:00 (Mon), received-check wording', async () => {
    const n = noticeOf(await (await fixture())('R6'))!;
    expect(show(n.at)).toBe('1405-08-04 10:00');
    expect(day(n.at)).toBe(WEEK_DAY.MON);
    expect(n.received).toBe(true);
  });

  it('PN06: R1 with the setting off → none', async () => {
    expect(noticeOf(await (await fixture())('R1'), now, false)).toBeNull();
  });

  it('PN07: R1 disabled → none', async () => {
    expect(noticeOf({ ...(await (await fixture())('R1')), enabled: false })).toBeNull();
  });

  it('PN08: R1 after pay (next 1405-09-01 09:00) → 1405-08-30 09:00 (Sat)', async () => {
    const n = noticeOf({ ...(await (await fixture())('R1')), nextTriggerAt: at('1405-09-01 09:00') })!;
    expect(show(n.at)).toBe('1405-08-30 09:00');
    expect(day(n.at)).toBe(WEEK_DAY.SAT);
  });

  it('PN09: catch-up at 1405-07-29 10:30, R2 not sent → shown now', async () => {
    const r2 = await (await fixture())('R2');
    const n = catchUpNotice(r2, true, at('1405-07-29 10:30'), TEHRAN)!;
    expect(show(n.at)).toBe('1405-07-29 10:00');
    expect(noticeOf(r2, at('1405-07-29 10:30'))).toBeNull();
  });

  it('PN09 guards: already sent, before noticeAt, master or item off → nothing', async () => {
    const r2 = await (await fixture())('R2');
    const t = at('1405-07-29 10:30');
    expect(catchUpNotice({ ...r2, preNoticeSentFor: r2.nextTriggerAt }, true, t, TEHRAN)).toBeNull();
    expect(catchUpNotice(r2, true, at('1405-07-29 09:59'), TEHRAN)).toBeNull();
    expect(catchUpNotice(r2, false, t, TEHRAN)).toBeNull();
    expect(catchUpNotice({ ...r2, preNoticeEnabled: false }, true, t, TEHRAN)).toBeNull();
  });

  it('PN10 boundary: at 1405-07-30 10:30 (due passed) no notice; on the due day before the time, none either', async () => {
    const r2 = await (await fixture())('R2');
    expect(catchUpNotice(r2, true, at('1405-07-30 10:30'), TEHRAN)).toBeNull();
    expect(catchUpNotice(r2, true, at('1405-07-30 09:00'), TEHRAN)).toBeNull();
  });

  it('PN11: Weekly financial Sat 18:00, next 1405-07-25 18:00 → none (1405-07-24 18:00 is past)', () => {
    const weekly = reminder({ finance: fin, time: { hour: 18, minute: 0 },
      recurrence: { kind: 'WEEKLY', days: new Set([WEEK_DAY.SAT]) }, nextTriggerAt: at('1405-07-25 18:00') });
    expect(day(at('1405-07-25 18:00'))).toBe(WEEK_DAY.SAT);
    expect(noticeOf(weekly)).toBeNull();
  });

  it('PN12: preNoticeSentFor == nextTriggerAt → none', async () => {
    const r1 = await (await fixture())('R1');
    expect(noticeOf({ ...r1, preNoticeSentFor: r1.nextTriggerAt })).toBeNull();
  });

  it('PN13: preNoticeEnabled = false on R1 → none', async () => {
    expect(noticeOf({ ...(await (await fixture())('R1')), preNoticeEnabled: false })).toBeNull();
  });

  it('PN14: master off + item on → none', async () => {
    expect(noticeOf({ ...(await (await fixture())('R1')), preNoticeEnabled: true }, now, false)).toBeNull();
  });

  it('PN15: both on → PN01 result', async () => {
    expect(show(noticeOf({ ...(await (await fixture())('R1')), preNoticeEnabled: true })!.at)).toBe('1405-07-30 09:00');
  });

  it('a later occurrence gets its own notice; sentFor of the pending one does not block it', async () => {
    const r1 = await (await fixture())('R1');
    const sent = { ...r1, preNoticeSentFor: r1.nextTriggerAt };
    expect(show(preNotice(sent, true, now, TEHRAN, at('1405-09-01 09:00'))!.at)).toBe('1405-08-30 09:00');
  });

  it('non-financial reminder → none', () => {
    expect(noticeOf(reminder({ finance: null, nextTriggerAt: at('1405-08-01 09:00') }))).toBeNull();
  });
});
