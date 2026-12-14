/** Home sections (Android v1.1 §4.2 with v1.6 §6.3), pure: finished → overdue → today → upcoming → disabled. */
import { toLocal } from '../../core/zone';
import { completionState } from '../finance/installmentCompletion';
import type { Payment } from '../model/finance';
import type { Reminder } from '../model/reminder';
import { effectiveTrigger } from '../schedule/effectiveTrigger';

export type SectionId = 'finished' | 'overdue' | 'today' | 'upcoming' | 'disabled';

/** `key` is "<kind>:<id>" — unique per list; handlers use the real `id`, never the key. */
export type HomeItem =
  | { kind: 'payment'; key: string; id: number; payment: Payment; reminder: Reminder | null; overdueDays: number; at: number }
  | { kind: 'reminder'; key: string; id: number; reminder: Reminder; at: number | null }
  | { kind: 'finished'; key: string; id: number; reminder: Reminder };

export interface HomeSection { readonly id: SectionId; readonly items: HomeItem[] }

export function buildSections(
  reminders: readonly Reminder[], payments: readonly Payment[], now: number, zone: string,
): HomeSection[] {
  const today = toLocal(now, zone).epochDay;
  const byId = new Map(reminders.map((r) => [r.id, r]));
  const rowItem = (p: Payment): HomeItem => ({
    kind: 'payment', key: `payment:${p.id}`, id: p.id, payment: p, reminder: byId.get(p.reminderId) ?? null,
    overdueDays: Math.max(0, today - p.dueEpochDay), at: p.dueAt,
  });
  const remItem = (r: Reminder): HomeItem => ({ kind: 'reminder', key: `reminder:${r.id}`, id: r.id, reminder: r, at: effectiveTrigger(r) });
  const time = (i: HomeItem) => (i.kind === 'finished' ? 0 : (i.at ?? Number.MAX_SAFE_INTEGER));
  const byTime = (a: HomeItem, b: HomeItem) => time(a) - time(b) || a.id - b.id;

  const finished: HomeItem[] = [];
  const live: Reminder[] = [];
  for (const r of reminders) {
    const state = completionState(r, payments);
    if (state === 'AWAITING_CONFIRMATION') finished.push({ kind: 'finished', key: `finished:${r.id}`, id: r.id, reminder: r });
    else if (state !== 'CONFIRMED') live.push(r);
  }
  const unpaid = payments.filter((p) => p.status === 'UNPAID' && !finished.some((f) => f.id === p.reminderId));
  const dayOf = (at: number) => toLocal(at, zone).epochDay;
  const enabled = live.filter((r) => r.enabled && effectiveTrigger(r) !== null);
  const sections: HomeSection[] = [
    { id: 'finished', items: finished },
    { id: 'overdue', items: unpaid.filter((p) => p.dueEpochDay < today).sort((a, b) => a.dueEpochDay - b.dueEpochDay || a.dueAt - b.dueAt).map(rowItem) },
    {
      id: 'today',
      items: [
        ...unpaid.filter((p) => p.dueEpochDay === today).map(rowItem),
        ...enabled.filter((r) => dayOf(effectiveTrigger(r)!) <= today).map(remItem),
      ].sort(byTime),
    },
    { id: 'upcoming', items: enabled.filter((r) => dayOf(effectiveTrigger(r)!) > today).map(remItem).sort(byTime) },
    { id: 'disabled', items: live.filter((r) => !r.enabled && (!r.finance || r.nextTriggerAt !== null)).map(remItem).sort(byTime) },
  ];
  return sections.filter((s) => s.items.length > 0);
}
