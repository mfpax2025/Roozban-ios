/** Editor state: loads the reminder (or a blank draft), validates, saves and deletes through the use cases. */
import { useEffect, useState } from 'react';
import { toLocal } from '../../core/zone';
import { type EditorDraft, type EditorError, draftOf, newDraft, nextRing, toReminder, validate } from '../../domain/editor/draft';
import type { Reminder } from '../../domain/model/reminder';
import type { UseCaseDeps } from '../../domain/usecase/ports';
import { deleteReminder, saveReminder } from '../../domain/usecase/reminders';
import { appDeps } from '../../notify/runtime';
import { stashDeleted } from './pendingDelete';

interface Loaded { d: UseCaseDeps; base: Reminder | null; draft: EditorDraft; missing: boolean }

/** `id` null = new reminder. `errors` stay empty until the first save attempt. */
export function useEditor(id: number | null) {
  const [s, setS] = useState<Loaded | null>(null);
  const [tried, setTried] = useState(false);
  const [late, setLate] = useState(false); // SaveReminder refused a Once that passed while editing
  useEffect(() => {
    void appDeps().then(async (d) => {
      const base = id === null ? null : await d.repos.reminders.get(id);
      const [now, zone] = [d.clock.now(), d.clock.zone];
      setS({ d, base, missing: id !== null && base === null, draft: base ? draftOf(base, now, zone) : newDraft(now, zone) });
    });
  }, [id]);
  if (!s) return null;
  const { d, base, draft } = s;
  const [now, zone] = [d.clock.now(), d.clock.zone];
  const errors: EditorError[] = tried ? [...validate(draft, now, zone, base?.finance != null), ...(late ? (['ONCE_IN_PAST'] as const) : [])] : [];
  return {
    draft, zone, errors, isNew: id === null, missing: s.missing, nextRingAt: nextRing(draft, now, zone), today: toLocal(now, zone).epochDay,
    set: (patch: Partial<EditorDraft>) => { setLate(false); setS({ ...s, draft: { ...draft, ...patch } }); },
    /** true = saved. */
    async save(): Promise<boolean> {
      setTried(true);
      if (validate(draft, d.clock.now(), zone, base?.finance != null).length > 0) return false;
      const r = await saveReminder(d, toReminder(draft, base));
      if (!r.ok) setLate(true);
      return r.ok;
    },
    async remove(): Promise<void> {
      const deleted = id === null ? null : await deleteReminder(d, id);
      if (deleted) stashDeleted(d, deleted);
    },
  };
}
