/**
 * @jest-environment node
 */
import { NOW_F, seedFixtureF } from '../../test/fixtures/fixtureF';
import { finance, payment, reminder } from '../../test/helpers/builders';
import { TEHRAN, at, jd, show, useCaseDeps as makeDeps } from '../../test/helpers/useCaseDeps';
import type { Reminder } from '../domain/model/reminder';
import { DEFAULT_SETTINGS } from '../domain/model/settings';
import { MAX_PENDING, type PlannedNotification, planNotifications } from './plan';

const now = at(NOW_F);
const plan = (rs: Reminder[], t = now, payments = [payment({ reminderId: -1 })]) =>
  planNotifications(rs, payments, DEFAULT_SETTINGS, t, TEHRAN);
const daily = (id: number, hour: number, next: string, over: Partial<Reminder> = {}) =>
  reminder({ id, title: `R${id}`, time: { hour, minute: 0 }, recurrence: { kind: 'DAILY', startDate: jd('1405-07-01') },
    nextTriggerAt: at(next), soundEnabled: true, ...over });
const of = (ps: PlannedNotification[], kind: string, id?: number) =>
  ps.filter((p) => p.kind === kind && (id === undefined || p.reminderId === id)).map((p) => show(p.time));

async function fixtureF() {
  const { d } = await makeDeps(NOW_F);
  const ids = await seedFixtureF(d);
  return { ids, reminders: await d.repos.reminders.all(), payments: await d.repos.payments.all() };
}

describe('planNotifications NW01–NW08 (TECHNICAL-iOS §7.2, Asia/Tehran)', () => {
  it('NW01: 3 Daily 08:00/13:00/21:00 at 1405-07-25 10:00 → 59 due through 08-14 21:00 + keep-alive 21:01', () => {
    const ps = plan([daily(1, 8, '1405-07-26 08:00'), daily(2, 13, '1405-07-25 13:00'), daily(3, 21, '1405-07-25 21:00')]);
    expect(ps).toHaveLength(MAX_PENDING);
    const due = ps.filter((p) => p.kind === 'due');
    expect(due).toHaveLength(59);
    expect(due.slice(0, 3).map((p) => show(p.time))).toEqual(['1405-07-25 13:00', '1405-07-25 21:00', '1405-07-26 08:00']);
    expect(show(due[58]!.time)).toBe('1405-08-14 21:00');
    const keep = ps[59]!;
    expect(keep).toMatchObject({ kind: 'keepalive', reminderId: null, title: 'روزبان', category: null, sound: true });
    expect(keep.body).toBe('برای فعال ماندن یادآورها، روزبان را باز کنید');
    expect(show(keep.time)).toBe('1405-08-14 21:01');
    expect(keep.identifier).toBe(`keepalive:${at('1405-08-14 21:01')}`);
  });

  it('NW02: fixture F → every candidate scheduled, no keep-alive', async () => {
    const { reminders, payments } = await fixtureF();
    const ps = plan(reminders, now, payments);
    expect(ps.length).toBeLessThan(MAX_PENDING);
    expect(ps.some((p) => p.kind === 'keepalive')).toBe(false);
  });

  it('NW03: R1 snoozed to 07-25 10:30 → snooze at 10:30 and R1 due 08-01 09:00 both present', async () => {
    const { ids, reminders, payments } = await fixtureF();
    const rs = reminders.map((r) => (r.id === ids.r.R1 ? { ...r, snoozedUntil: at('1405-07-25 10:30') } : r));
    const ps = plan(rs, now, payments);
    const ids1 = ps.map((p) => p.identifier);
    expect(ids1).toContain(`snooze:${ids.r.R1}:${at('1405-07-25 10:30')}`);
    expect(ids1).toContain(`due:${ids.r.R1}:${at('1405-08-01 09:00')}`);
    expect(ps[0]).toMatchObject({ kind: 'snooze', title: 'اجاره خانه', body: 'تعویق‌شده · ۱۰:۳۰', category: 'alarm_fin' });
  });

  it('NW04: notices at PN01 (R1), PN02 (R2), PN05 (R6); none for R5 or the daily R8', async () => {
    const { ids, reminders, payments } = await fixtureF();
    const ps = plan(reminders, now, payments);
    expect(of(ps, 'notice', ids.r.R1)[0]).toBe('1405-07-30 09:00');
    expect(of(ps, 'notice', ids.r.R2)[0]).toBe('1405-07-29 10:00');
    expect(of(ps, 'notice', ids.r.R6)).toEqual(['1405-08-04 10:00']);
    expect(of(ps, 'notice', ids.r.R5)).toEqual([]);
    expect(of(ps, 'notice', ids.r.R8)).toEqual([]);
    const r6 = ps.find((p) => p.kind === 'notice' && p.reminderId === ids.r.R6)!;
    expect(r6).toMatchObject({ title: 'فردا سررسید چک دریافتی: چک آقای رضایی', category: null, sound: true });
    expect(r6.body).toBe('۱۸٬۰۰۰٬۰۰۰ تومان · سه‌شنبه ۵ آبان ۱۴۰۵، ۱۰:۰۰');
    const r1 = ps.find((p) => p.kind === 'notice' && p.reminderId === ids.r.R1)!;
    expect(r1.title).toBe('فردا سررسید: اجاره خانه');
  });

  it('NW05: soundEnabled = false → its due requests have no sound', () => {
    const ps = plan([daily(1, 13, '1405-07-25 13:00', { soundEnabled: false }), daily(2, 14, '1405-07-25 14:00')]);
    expect(ps.filter((p) => p.reminderId === 1).every((p) => !p.sound)).toBe(true);
    expect(ps.filter((p) => p.reminderId === 2).every((p) => p.sound)).toBe(true);
  });

  it('NW06: disabled reminder, Once in the past, CONFIRMED loan → nothing planned', () => {
    const loan = finance({ category: 'INSTALLMENT', amount: 1_000, installmentTotal: 12, installmentsPaidBefore: 0 });
    const ps = plan([
      daily(1, 13, '1405-07-25 13:00', { enabled: false }),
      reminder({ id: 2, recurrence: { kind: 'ONCE', date: jd('1405-07-20') }, nextTriggerAt: at('1405-07-20 09:30') }),
      reminder({ id: 3, recurrence: { kind: 'ONCE', date: jd('1405-07-20') }, nextTriggerAt: null, enabled: false }),
      reminder({ id: 4, recurrence: { kind: 'MONTHLY', dayOfMonth: 5 }, nextTriggerAt: at('1405-08-05 09:30'),
        finance: loan, completedAt: at('1405-07-01 10:00') }),
    ]);
    expect(ps).toEqual([]);
  });

  it('NW07: same inputs twice → identical identifier sets', async () => {
    const { reminders, payments } = await fixtureF();
    const ids = () => plan(reminders, now, payments).map((p) => p.identifier);
    expect(ids()).toEqual(ids());
    expect(new Set(ids()).size).toBe(ids().length);
  });

  it('NW08: due and snooze of the same reminder 30 s apart → only the snooze', () => {
    const ps = plan([daily(1, 13, '1405-07-25 13:00', { snoozedUntil: at('1405-07-25 13:00') + 30_000 })]);
    expect(ps[0]!.kind).toBe('snooze');
    expect(of(ps, 'due')[0]).toBe('1405-07-26 13:00');
  });
});

describe('planNotifications — limits and texts', () => {
  it('stops at the installment total (paid before + ledger rows)', () => {
    const f = finance({ category: 'INSTALLMENT', amount: 4_200_000, installmentTotal: 3, installmentsPaidBefore: 1 });
    const r = reminder({ id: 5, recurrence: { kind: 'MONTHLY', dayOfMonth: 1 }, time: { hour: 9, minute: 0 },
      nextTriggerAt: at('1405-08-01 09:00'), finance: f, preNoticeEnabled: false });
    expect(of(plan([r], now, [payment({ reminderId: 5 })]), 'due')).toEqual(['1405-08-01 09:00']);
    expect(of(plan([r], now, []), 'due')).toEqual(['1405-08-01 09:00', '1405-09-01 09:00']);
  });

  it('due texts: title, date/time body (+ amount for financial), category per kind', async () => {
    const { ids, reminders, payments } = await fixtureF();
    const ps = plan(reminders, now, payments);
    const r1 = ps.find((p) => p.identifier === `due:${ids.r.R1}:${at('1405-08-01 09:00')}`)!;
    expect(r1).toMatchObject({ title: 'اجاره خانه', category: 'alarm_fin', sound: true });
    expect(r1.body).toBe('۱۵٬۰۰۰٬۰۰۰ تومان · جمعه ۱ آبان ۱۴۰۵، ۰۹:۰۰');
    expect(ps.find((p) => p.kind === 'due' && p.reminderId === ids.r.R6)!.category).toBe('alarm_fin_received');
    const r8 = ps.find((p) => p.kind === 'due' && p.reminderId === ids.r.R8)!;
    expect(r8).toMatchObject({ category: 'alarm', body: 'یکشنبه ۲۶ مهر ۱۴۰۵، ۰۸:۰۰' });
  });

  it('never plans a time at or before now', () => {
    expect(plan([daily(1, 10, '1405-07-25 10:00')]).every((p) => p.time > now)).toBe(true);
  });
});
