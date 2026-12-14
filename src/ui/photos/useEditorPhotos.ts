/** Editor photos (boards 120–127, Android v1.3 B6): a saved reminder's rows change at once; a new one keeps files aside until Save. */
import { useCallback, useEffect, useState } from 'react';
import type { Attachment } from '../../domain/model/attachment';
import { MAX_PHOTOS } from '../../domain/model/attachment';
import { type NewPhoto, attachPhotos } from '../../domain/photos/ownership';
import type { UseCaseDeps } from '../../domain/usecase/ports';
import { appDeps } from '../../notify/runtime';
import { addPhotos, deletePhoto, preparePhotos } from '../../photos/addPhotos';
import { photoFile, photoFiles } from '../../photos/store';
import { usePhotoLaunchers } from './usePhotoLaunchers';

export interface Thumb { readonly key: string; readonly uri: string; readonly storage: Attachment['storage'] }

/** `id` null = new reminder (the launch target 0 = "pending": no owner row yet). */
export function useEditorPhotos(id: number | null) {
  const [d, setD] = useState<UseCaseDeps | null>(null);
  const [rows, setRows] = useState<Attachment[]>([]);
  const [pending, setPending] = useState<NewPhoto[]>([]);
  const [savedInside, setSavedInside] = useState(false);
  const reload = useCallback(async (deps: UseCaseDeps) => { if (id !== null) setRows(await deps.repos.attachments.forOwner('REMINDER', id)); }, [id]);
  useEffect(() => { void appDeps().then((deps) => { setD(deps); return reload(deps); }); }, [reload]);

  const launchers = usePhotoLaunchers<number>(async (target, uris) => {
    if (!d) return;
    const r = target === 0 ? await preparePhotos(d, uris, MAX_PHOTOS - pending.length) : await addPhotos(d, { type: 'REMINDER', id: target }, uris);
    if (target === 0) setPending((p) => [...p, ...r.photos]); else await reload(d);
    setSavedInside(r.savedInside);
  });
  const shown: readonly (NewPhoto | Attachment)[] = id === null ? pending : rows;
  const count = shown.length;
  return {
    count, savedInside, clearSavedInside: () => setSavedInside(false), storage: d?.settings.read().photoStorage ?? 'INTERNAL',
    photos: shown.map((p, i): Thumb => ({ key: 'id' in p ? String(p.id) : p.location, uri: photoFile(p.location).uri, storage: shown[i]!.storage })),
    /** The screen calls this after the add sheet asked for a launch (never from inside the sheet). */
    launch: (kind: 'camera' | 'library') => (kind === 'library' ? launchers.pickFromLibrary(id ?? 0, count) : launchers.takePhoto(id ?? 0, count)),
    async remove(index: number) {
      if (id === null) { await photoFiles.remove(pending[index]!.location); setPending((p) => p.filter((_, i) => i !== index)); return; }
      if (d) { await deletePhoto(d, rows[index]!); await reload(d); }
    },
    /** After a successful Save of a new reminder: the kept-aside photos become its rows. */
    async attachPending(savedId: number) { if (d && pending.length > 0) await attachPhotos(d.repos.attachments, { type: 'REMINDER', id: savedId }, pending, d.clock.now()); },
    /** Photos Settings choice «ذخیره در»: flips INTERNAL ↔ GALLERY (Settings phase gets the full dialog). */
    toggleStorage() { if (d) d.settings.write('photoStorage', d.settings.read().photoStorage === 'GALLERY' ? 'INTERNAL' : 'GALLERY'); },
  };
}
