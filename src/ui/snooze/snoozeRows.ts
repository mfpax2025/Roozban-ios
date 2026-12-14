/** Texts of the snooze sheet — every time comes from `snoozeOptions` (Android v1.2 §5, W1, W4). */
import { timeText } from '../../core/format/jalaliText';
import { toLocal } from '../../core/zone';
import { presets, tomorrowSameTime, type SnoozeContext, type SnoozeNote, type SnoozeTarget } from '../../domain/schedule/snoozeOptions';
import type { Reminder } from '../../domain/model/reminder';
import type { UseCaseDeps } from '../../domain/usecase/ports';
import { getLanguage, t } from '../../i18n/t';
import { when } from '../../notify/texts';

export type Row = { key: string; label: string; sub: string; target: SnoozeTarget };

/** «۰۸:۳۰» */
export const clockText = (at: number, zone: string): string => {
  const l = toLocal(at, zone);
  return timeText(l.hour, l.minute, getLanguage() === 'fa');
};

/** «یکشنبه ۲۶ مهر، ۰۸:۰۰» (the year is dropped). */
const dayTime = (at: number, zone: string): string => {
  const [date, time] = when(at, zone);
  return `${date.replace(/ \S+$/, '')}${getLanguage() === 'fa' ? '،' : ','} ${time}`;
};

export const untilText = (s: SnoozeTarget, zone: string): string =>
  s.day === 0 ? t('snooze_until', clockText(s.at, zone)) : dayTime(s.at, zone);

/** Ten presets; «فردا همین ساعت» only when W1 allows it. */
export function rows(c: SnoozeContext): Row[] {
  const list: Row[] = presets(c).map((p) => ({
    key: String(p.minutes), label: t(`snooze_preset_${p.minutes}`), sub: untilText(p, c.zone), target: p,
  }));
  const tom = tomorrowSameTime(c);
  return tom ? [...list, { key: 'tomorrow', label: t('snooze_preset_tomorrow'), sub: dayTime(tom.at, c.zone), target: tom }] : list;
}

export const confirmText = (s: SnoozeTarget, zone: string): string =>
  t(s.day === 0 ? 'snooze_confirm_today' : 'snooze_confirm_tomorrow', clockText(s.at, zone));

export const noteText = (n: SnoozeNote, zone: string): string =>
  t(n.kind === 'EQUAL' ? 'snooze_note_equal' : 'snooze_note_earlier', dayTime(n.at, zone));

/** `originalAt`: when this ring was due — a snoozed alarm rang at `snoozedUntil`, otherwise `now`. */
export const contextFor = (d: UseCaseDeps, r: Reminder): SnoozeContext => ({
  now: d.clock.now(), zone: d.clock.zone, originalAt: r.snoozedUntil ?? d.clock.now(), nextRegular: r.nextTriggerAt,
});
