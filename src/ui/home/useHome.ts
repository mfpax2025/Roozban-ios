/** Home state and actions: loads and sections the data, runs Paid/toggle/finish with undo; the snooze sheet for a missed reminder (boards 112/113). */
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { type MonthSummary, summaryPages } from '../../domain/finance/monthSummary';
import { buildSections, type HomeSection } from '../../domain/home/sections';
import type { Payment } from '../../domain/model/finance';
import type { Attachment } from '../../domain/model/attachment';
import type { Reminder } from '../../domain/model/reminder';
import { completeInstallments, markPaid, payDueToday, undoCompleteInstallments, undoPaid, type PayResult } from '../../domain/usecase/ledger';
import type { UseCaseDeps } from '../../domain/usecase/ports';
import { restorePhotos } from '../../domain/photos/ownership';
import { photoFiles } from '../../photos/store';
import { restoreReminder, setEnabled, snooze } from '../../domain/usecase/reminders';
import type { SnoozeContext } from '../../domain/schedule/snoozeOptions';
import { t } from '../../i18n/t';
import { activate, appDeps } from '../../notify/runtime';
import { takeDeleted } from '../editor/pendingDelete';
import { confirmFeedback } from '../../feedback/confirm';
import type { LoanFinished } from '../components/LoanFinishedDialog';
import { contextFor } from '../snooze/snoozeRows';
import { snoozedText } from './cardText';

export interface Snack { message: string; action?: { label: string; run: () => Promise<unknown> } }
export interface HomeData {
  d: UseCaseDeps; now: number; zone: string; sections: HomeSection[];
  payments: Payment[]; attachments: Attachment[]; empty: boolean;
  /** Month pager pages; null without financial reminders (v1.1 V4). */
  pages: readonly [MonthSummary, MonthSummary] | null;
}

export function useHome() {
  const [data, setData] = useState<HomeData | null>(null);
  const [snack, setSnack] = useState<Snack | null>(null);
  const [loan, setLoan] = useState<LoanFinished | null>(null);
  const [sheet, setSheet] = useState<{ r: Reminder; ctx: SnoozeContext } | null>(null);
  const load = useCallback(async () => {
    await activate(); // catch-up first, then read (rule 13)
    const d = await appDeps();
    const [reminders, payments, attachments] = await Promise.all([d.repos.reminders.all(), d.repos.payments.all(), d.repos.attachments.all()]);
    const [now, zone] = [d.clock.now(), d.clock.zone];
    setData({ d, now, zone, payments, attachments, empty: reminders.length === 0, pages: reminders.some((r) => r.finance) ? summaryPages(reminders, payments, now, zone) : null, sections: buildSections(reminders, payments, now, zone) });
  }, []);
  const undoable = useCallback((message: string, undo: () => Promise<unknown>): Snack => ({ message, action: { label: t('home_undo_action'), run: () => undo().then(load) } }), [load]);
  const refresh = useCallback(async () => {
    await load();
    const gone = takeDeleted(); // the editor just deleted a reminder: «یادآور حذف شد» with undo (L10)
    if (gone) setSnack(undoable(t('home_undo_message'), async () => { await restoreReminder(gone.d, gone.deleted); await restorePhotos(gone.d.repos.attachments, photoFiles, gone.deleted.photos); }));
  }, [load, undoable]);
  useFocusEffect(useCallback(() => void refresh().catch((e: unknown) => console.warn('home refresh failed', e)), [refresh]));
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => s === 'active' && void refresh());
    return () => sub.remove();
  }, [refresh]);

  const run = async <T,>(work: () => Promise<T>, next?: (r: T) => Snack | null) => {
    const result = await work();
    setSnack(next?.(result) ?? null);
    await refresh();
  };
  /** Chime + haptic; the last installment shows the finished dialog instead of the undo snackbar (FD01). */
  const announce = async (d: UseCaseDeps, paymentId: number) => {
    const p = await d.repos.payments.get(paymentId);
    const r = p && (await d.repos.reminders.get(p.reminderId));
    if (r) setLoan({ id: r.id, title: r.title, total: r.finance?.installmentTotal ?? 0 });
  };
  const paid = (d: UseCaseDeps) => (r: PayResult | null) => {
    if (!r) return null;
    void confirmFeedback(d);
    if (!r.finishedLoan) return undoable(t('home_payment_undo_message'), () => undoPaid(d, r));
    void announce(d, r.paymentId);
    return null;
  };
  const openSnooze = async (id: number) => {
    const d = await appDeps();
    const r = await d.repos.reminders.get(id);
    if (!r) return;
    const due = (await d.repos.payments.forReminder(id)).filter((p) => p.status === 'UNPAID').map((p) => p.dueAt);
    const ctx = contextFor(d, r);
    setSheet({ r, ctx: { ...ctx, originalAt: due.length ? Math.max(...due) : ctx.originalAt } });
  };
  return {
    data, snack, sheet, loan, closeLoan: () => setLoan(null), openSnooze, dismissSnack: () => setSnack(null), say: (message: string) => setSnack({ message }), closeSnooze: () => setSheet(null),
    confirmSnooze: async (at: number) => {
      const ok = await snooze(data!.d, sheet!.r.id, at);
      setSheet(null);
      setSnack(ok ? { message: snoozedText(at, data!.d.clock.now(), data!.d.clock.zone) } : null);
      await refresh();
    },
    toggle: (id: number, on: boolean) => run(() => setEnabled(data!.d, id, on)),
    markPaid: (paymentId: number) => run(() => markPaid(data!.d, paymentId), paid(data!.d)),
    payReminder: (id: number) => run(() => payDueToday(data!.d, id), paid(data!.d)),
    finish: (id: number) => run(() => completeInstallments(data!.d, id), (ok) => ok ? undoable(t('loan_ended'), () => undoCompleteInstallments(data!.d, id)) : null),
  };
}
