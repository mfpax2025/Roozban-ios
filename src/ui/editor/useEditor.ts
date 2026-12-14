/** Editor state: loads the reminder (or a blank draft), validates, saves and deletes through the use cases. */
import { useEffect, useState } from 'react';
import { toLocal } from '../../core/zone';
import { type EditorDraft, type EditorError, draftOf, newDraft, nextRing, toReminder, validate } from '../../domain/editor/draft';
import { type FinanceDraft, nextInstallment, noticeLine, offNeedsConfirm } from '../../domain/editor/finance';
import type { Reminder } from '../../domain/model/reminder';
import type { UseCaseDeps } from '../../domain/usecase/ports';
import { deleteReminder, saveReminder } from '../../domain/usecase/reminders';
import { appDeps } from '../../notify/runtime';
import { stashDeleted } from './pendingDelete';

interface Loaded { d: UseCaseDeps; base: Reminder | null; draft: EditorDraft; missing: boolean; rows: number; unpaid: number }

/** `id` null = new reminder; `onSaved` runs after a successful Save (pending photos). `errors` stay empty until the first save attempt. */
export function useEditor(id: number | null, onSaved?: (savedId: number) => Promise<void>) {
  const [s, setS] = useState<Loaded | null>(null);
  const [tried, setTried] = useState(false);
  const [late, setLate] = useState(false); // SaveReminder refused a Once that passed while editing
  useEffect(() => {
    void appDeps().then(async (d) => {
      const base = id === null ? null : await d.repos.reminders.get(id);
      const rows = base ? await d.repos.payments.forReminder(base.id) : [];
      const [now, zone] = [d.clock.now(), d.clock.zone];
      setS({
        d, base, missing: id !== null && base === null, draft: base ? draftOf(base, now, zone) : newDraft(now, zone),
        rows: rows.length, unpaid: rows.filter((p) => p.status === 'UNPAID').length,
      });
    });
  }, [id]);
  if (!s) return null;
  const { d, base, draft } = s;
  const [now, zone] = [d.clock.now(), d.clock.zone];
  const errors: EditorError[] = tried ? [...validate(draft, now, zone), ...(late ? (['ONCE_IN_PAST'] as const) : [])] : [];
  const nextRingAt = nextRing(draft, now, zone);
  const set = (patch: Partial<EditorDraft>) => { setLate(false); setS({ ...s, draft: { ...draft, ...patch } }); };
  return {
    draft, zone, errors, isNew: id === null, missing: s.missing, nextRingAt, today: toLocal(now, zone).epochDay, set,
    setFin: (patch: Partial<FinanceDraft>) => set({ fin: { ...draft.fin, ...patch } }),
    notice: noticeLine(draft.frequency, nextRingAt, draft.fin.preNotice, d.settings.read().preNoticeEnabled, now, zone),
    nextInstallment: nextInstallment(draft.fin, s.rows),
    /** L12: switching «یادآور مالی» off must be confirmed first. */
    offNeedsConfirm: offNeedsConfirm(base, s.unpaid),
    /** true = saved. */
    async save(): Promise<boolean> {
      setTried(true);
      if (validate(draft, d.clock.now(), zone).length > 0) return false;
      const r = await saveReminder(d, toReminder(draft, base));
      if (!r.ok) setLate(true); else await onSaved?.(r.id);
      return r.ok;
    },
    async remove(): Promise<void> {
      const deleted = id === null ? null : await deleteReminder(d, id);
      if (deleted) stashDeleted(d, deleted);
    },
  };
}
