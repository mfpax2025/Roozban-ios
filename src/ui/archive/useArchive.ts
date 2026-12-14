/** Archive state: payments, the live range and category filter, the selected tab (Android v1.4 §8). */
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Share } from 'react-native';
import { type YearMonth, archiveReport, defaultRange } from '../../domain/finance/archiveReport';
import type { FinCategory, Payment } from '../../domain/model/finance';
import type { UseCaseDeps } from '../../domain/usecase/ports';
import { appDeps } from '../../notify/runtime';
import { shareText } from './archiveText';

export type ArchiveTab = 'report' | 'payments';
export interface Range { from: YearMonth; to: YearMonth }

export function useArchive() {
  const [d, setD] = useState<UseCaseDeps | null>(null);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [range, setRange] = useState<Range | null>(null); // null = the default range (v1.3 §7.2)
  const [categories, setCategories] = useState<ReadonlySet<FinCategory>>(new Set());
  const [tab, setTab] = useState<ArchiveTab>('report');
  useFocusEffect(useCallback(() => {
    void appDeps().then(async (deps) => { const rows = await deps.repos.payments.all(); setPayments(rows); setD(deps); });
  }, []));
  if (!d) return null;
  const { from, to } = range ?? defaultRange(payments, d.clock.now(), d.clock.zone);
  const report = archiveReport(payments, from, to, categories, d.clock.zone);
  return {
    d, report, tab, setTab, setRange, categories,
    toggleCategory: (c: FinCategory) => setCategories((s) => new Set(s.has(c) ? [...s].filter((x) => x !== c) : [...s, c])),
    clearCategories: () => setCategories(new Set()),
    empty: report.months.every((m) => m.rows.length === 0),
    share: () => Share.share({ message: shareText(report, d.clock.zone) }),
  };
}
