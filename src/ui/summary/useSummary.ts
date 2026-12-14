/** Loads the two summary months (this / next) with the clock they were computed at; reloads on focus. */
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { type MonthSummary, summaryPages } from '../../domain/finance/monthSummary';
import { appDeps } from '../../notify/runtime';

export interface SummaryData { pages: readonly [MonthSummary, MonthSummary]; now: number; zone: string }

export function useSummary(): SummaryData | null {
  const [data, setData] = useState<SummaryData | null>(null);
  const load = useCallback(async () => {
    const d = await appDeps();
    const [reminders, rows] = await Promise.all([d.repos.reminders.all(), d.repos.payments.all()]);
    const [now, zone] = [d.clock.now(), d.clock.zone];
    setData({ pages: summaryPages(reminders, rows, now, zone), now, zone });
  }, []);
  useFocusEffect(useCallback(() => void load().catch((e: unknown) => console.warn('summary load failed', e)), [load]));
  return data;
}
