/** Payment detail state (v1.2 §10, v1.3 §9.3): the payment snapshot, its receipts, unmark. The reminder is only asked for «exists». */
import { useCallback, useEffect, useState } from 'react';
import type { Attachment } from '../../domain/model/attachment';
import { MAX_PHOTOS } from '../../domain/model/attachment';
import type { Payment } from '../../domain/model/finance';
import type { UseCaseDeps } from '../../domain/usecase/ports';
import { markUnpaid } from '../../domain/usecase/ledger';
import { appDeps } from '../../notify/runtime';
import { addPhotos, deletePhoto } from '../../photos/addPhotos';
import { photoFile } from '../../photos/store';
import { usePhotoLaunchers } from '../photos/usePhotoLaunchers';
import type { Thumb } from '../photos/useEditorPhotos';
import { flashArchive } from './useArchive';
import { t } from '../../i18n/t';

export function usePaymentDetail(id: number) {
  const [d, setD] = useState<UseCaseDeps | null>(null);
  const [payment, setPayment] = useState<Payment | null>(null);
  const [rows, setRows] = useState<Attachment[]>([]);
  const [canUnmark, setCanUnmark] = useState(false);
  const [savedInside, setSavedInside] = useState(false);
  const load = useCallback(async (deps: UseCaseDeps) => {
    const p = await deps.repos.payments.get(id);
    setPayment(p); setRows(await deps.repos.attachments.forOwner('PAYMENT', id));
    setCanUnmark(p?.status === 'PAID' && (await deps.repos.reminders.get(p.reminderId)) !== null); // the menu is hidden when the reminder is gone (OR02)
  }, [id]);
  useEffect(() => { void appDeps().then((deps) => { setD(deps); return load(deps); }); }, [load]);
  const launchers = usePhotoLaunchers<number>(async (target, uris) => {
    if (!d) return;
    setSavedInside((await addPhotos(d, { type: 'PAYMENT', id: target }, uris)).savedInside);
    await load(d);
  });
  return {
    d, payment, canUnmark, savedInside, clearSavedInside: () => setSavedInside(false), count: rows.length, full: rows.length >= MAX_PHOTOS,
    storage: d?.settings.read().photoStorage ?? 'INTERNAL',
    photos: rows.map((r): Thumb => ({ key: String(r.id), uri: photoFile(r.location).uri, storage: r.storage })),
    /** Screen-level launch (I8): the sheet only asks. */
    launch: (kind: 'camera' | 'library') => (kind === 'library' ? launchers.pickFromLibrary(id, rows.length) : launchers.takePhoto(id, rows.length)),
    toggleStorage() { if (d) d.settings.write('photoStorage', d.settings.read().photoStorage === 'GALLERY' ? 'INTERNAL' : 'GALLERY'); },
    async remove(index: number) { if (d) { await deletePhoto(d, rows[index]!); await load(d); } },
    /** Confirmed unmark: true when the row left the archive (the archive then shows the snackbar). */
    async unmark() {
      if (!d || (await markUnpaid(d, id)) !== 'OK') return false;
      flashArchive(t('unmark_done'));
      return true;
    },
  };
}
