/** Archive state: payments, the live range and category filter, the selected tab (Android v1.4 §8). */
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Share } from 'react-native';
import { addPhotos } from '../../photos/addPhotos';
import { markUnpaid } from '../../domain/usecase/ledger';
import { t } from '../../i18n/t';
import { usePhotoLaunchers } from '../photos/usePhotoLaunchers';
import type { Snack } from '../home/useHome';
import { type YearMonth, archiveReport, defaultRange } from '../../domain/finance/archiveReport';
import type { PhotoStorage } from '../../domain/model/attachment';
import type { FinCategory, Payment } from '../../domain/model/finance';
import type { UseCaseDeps } from '../../domain/usecase/ports';
import { appDeps } from '../../notify/runtime';
import { shareText } from './archiveText';

/** A message for the archive from a screen that closed on top of it (payment detail unmark). */
let flash: string | null = null;
export const flashArchive = (message: string) => { flash = message; };

export type ArchiveTab = 'report' | 'payments';
export interface Range { from: YearMonth; to: YearMonth }

export function useArchive() {
  const [d, setD] = useState<UseCaseDeps | null>(null);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [range, setRange] = useState<Range | null>(null); // null = the default range (v1.3 §7.2)
  const [categories, setCategories] = useState<ReadonlySet<FinCategory>>(new Set());
  const [tab, setTab] = useState<ArchiveTab>('report');
  const [photoCounts, setPhotoCounts] = useState<ReadonlyMap<number, number>>(new Map()); // payment id -> receipts
  const [live, setLive] = useState<ReadonlySet<number>>(new Set()); // reminders that still exist
  const [snack, setSnack] = useState<Snack | null>(null);
  const [sheet, setSheet] = useState<number | null>(null); // payment id of the open add-receipt sheet (screen state, I8)
  const [storage, setStorage] = useState<PhotoStorage>('INTERNAL');
  const load = useCallback(async () => {
    const deps = await appDeps();
    const [rows, photos, reminders] = await Promise.all([deps.repos.payments.all(), deps.repos.attachments.all(), deps.repos.reminders.all()]);
    const counts = new Map<number, number>();
    for (const a of photos) if (a.ownerType === 'PAYMENT') counts.set(a.ownerId, (counts.get(a.ownerId) ?? 0) + 1);
    setPayments(rows); setPhotoCounts(counts); setLive(new Set(reminders.map((r) => r.id))); setD(deps); setStorage(deps.settings.read().photoStorage);
    if (flash) { setSnack({ message: flash }); flash = null; }
  }, []);
  useFocusEffect(useCallback(() => void load().catch((e: unknown) => console.warn('archive load failed', e)), [load]));
  const launchers = usePhotoLaunchers<number>(async (id, uris) => {
    if (!d) return;
    if ((await addPhotos(d, { type: 'PAYMENT', id }, uris)).added > 0) setSnack({ message: t('receipt_added_snackbar') });
    await load();
  });
  if (!d) return null;
  const { from, to } = range ?? defaultRange(payments, d.clock.now(), d.clock.zone);
  const report = archiveReport(payments, from, to, categories, d.clock.zone);
  return {
    d, report, tab, setTab, setRange, categories, snack, dismissSnack: () => setSnack(null), photoCounts,
    storage, sheet: sheet === null ? null : { payment: payments.find((p) => p.id === sheet)!, count: photoCounts.get(sheet) ?? 0 },
    openReceipt: setSheet, closeSheet: () => setSheet(null),
    toggleStorage() { const next = storage === 'GALLERY' ? 'INTERNAL' : 'GALLERY'; d.settings.write('photoStorage', next); setStorage(next); },
    /** The sheet only asks; the screen closes it and launches the picker for the remembered payment. */
    launch(kind: 'camera' | 'library') {
      const [id, count] = [sheet!, photoCounts.get(sheet!) ?? 0];
      setSheet(null);
      return kind === 'library' ? launchers.pickFromLibrary(id, count) : launchers.takePhoto(id, count);
    },
    reminderGone: (p: Payment) => !live.has(p.reminderId),
    toggleCategory: (c: FinCategory) => setCategories((s) => new Set(s.has(c) ? [...s].filter((x) => x !== c) : [...s, c])),
    clearCategories: () => setCategories(new Set()),
    empty: report.months.every((m) => m.rows.length === 0),
    /** Confirmed «علامت پرداخت‌نشده» (L09): the row leaves the archive. */
    async unmark(paymentId: number) {
      if ((await markUnpaid(d, paymentId)) === 'OK') setSnack({ message: t('unmark_done') });
      await load();
    },
    share: () => Share.share({ message: shareText(report, d.clock.zone) }),
  };
}
