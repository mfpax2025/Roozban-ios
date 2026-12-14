import { TEHRAN, at, show } from '../../../test/helpers/useCaseDeps';
import { type SnoozeContext, afterDuration, atTime, presets, tomorrowSameTime } from './snoozeOptions';

const ctx = (now: string, originalAt: string | null = null, nextRegular: string | null = null): SnoozeContext => ({
  now: at(now), zone: TEHRAN, originalAt: originalAt === null ? null : at(originalAt),
  nextRegular: nextRegular === null ? null : at(nextRegular),
});
const hhmm = (t: { at: number }) => show(t.at)!.slice(11);
const full = (t: { at: number } | null) => (t === null ? null : show(t.at));

// Android v1.2 §5.2 and v1.3 §6 — fixed truth (Asia/Tehran).
describe('snoozeOptions SN01–SN13', () => {
  it('SN01: presets from 08:00 (+ the iOS 24 h preset)', () => {
    const p = presets(ctx('1405-07-25 08:00', '1405-07-25 08:00'));
    expect(p.slice(0, 9).map(hhmm)).toEqual(['08:05', '08:10', '08:15', '08:30', '09:00', '10:00', '11:00', '14:00', '20:00']);
    expect(p.map((o) => o.minutes)).toEqual([5, 10, 15, 30, 60, 120, 180, 360, 720, 1440]);
    expect(full(p[9]!)).toBe('1405-07-26 08:00');
  });
  it('SN02: tomorrow same time, equal note', () => {
    const t = tomorrowSameTime(ctx('1405-07-25 08:00', '1405-07-25 08:00', '1405-07-26 08:00'))!;
    expect(full(t)).toBe('1405-07-26 08:00');
    expect(t.day).toBe(1);
    expect(t.note).toEqual({ kind: 'EQUAL', at: at('1405-07-26 08:00') });
  });
  it('SN03: presets from 09:20', () => {
    expect(presets(ctx('1405-07-25 09:20', '1405-07-25 08:00')).slice(0, 9).map(hhmm))
      .toEqual(['09:25', '09:30', '09:35', '09:50', '10:20', '11:20', '12:20', '15:20', '21:20']);
  });
  it('SN04: tomorrow from 09:20 → 07-26 08:00 (22 h 40 m)', () => {
    const t = tomorrowSameTime(ctx('1405-07-25 09:20', '1405-07-25 08:00'))!;
    expect(full(t)).toBe('1405-07-26 08:00');
    expect(t.at - at('1405-07-25 09:20')).toBe((22 * 60 + 40) * 60_000);
  });
  it('SN05: tomorrow hidden when not after now', () => {
    expect(tomorrowSameTime(ctx('1405-07-26 08:30', '1405-07-25 08:00'))).toBeNull();
    expect(tomorrowSameTime(ctx('1405-07-26 08:30'))).toBeNull();
  });
  it('SN06–SN10: custom duration', () => {
    const c = ctx('1405-07-25 08:00');
    const d = (h: number, m: number) => afterDuration(c, h, m);
    expect([full(d(6, 30) as { at: number }), (d(6, 30) as { day: number }).day]).toEqual(['1405-07-25 14:30', 0]);
    expect([full(d(22, 0) as { at: number }), (d(22, 0) as { day: number }).day]).toEqual(['1405-07-26 06:00', 1]);
    expect(full(d(24, 0) as { at: number })).toBe('1405-07-26 08:00');
    expect(d(24, 5)).toBe('TOO_LONG');
    expect(d(0, 0)).toBe('INVALID');
  });
  it('SN11–SN12: custom time rolls to tomorrow when not after now', () => {
    const c = ctx('1405-07-25 08:00');
    expect(full(atTime(c, 7, 59))).toBe('1405-07-26 07:59');
    expect(full(atTime(c, 8, 0))).toBe('1405-07-26 08:00');
    expect(full(atTime(c, 8, 1))).toBe('1405-07-25 08:01');
    expect(atTime(c, 8, 1).day).toBe(0);
  });
  it('SN13: 12 h preset after the next regular ring → earlier note with its time', () => {
    const p = presets(ctx('1405-07-25 08:00', '1405-07-25 08:00', '1405-07-25 18:00'));
    const twelve = p.find((o) => o.minutes === 720)!;
    expect(hhmm(twelve)).toBe('20:00');
    expect(twelve.note).toEqual({ kind: 'EARLIER', at: at('1405-07-25 18:00') });
    expect(p.find((o) => o.minutes === 360)!.note).toBeNull();
  });
});
