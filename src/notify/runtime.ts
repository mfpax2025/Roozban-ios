/** App wiring: one set of use-case deps; catch-up (then sync) on start and every activation (§7.3, §7.6). */
import { useEffect } from 'react';
import { AppState } from 'react-native';
import { createSystemClock } from '../core/clock';
import { openDb } from '../data/db';
import { createRepositories } from '../data/repositories';
import { readSettings, writeSetting } from '../data/settings';
import { catchUp } from '../domain/usecase/catchUp';
import type { UseCaseDeps } from '../domain/usecase/ports';
import { createScheduler } from './scheduler';

const clock = createSystemClock();
let deps: Promise<UseCaseDeps> | null = null;
let queue: Promise<void> = Promise.resolve();

export function appDeps(): Promise<UseCaseDeps> {
  deps ??= openDb().then((db) => {
    const base = { repos: createRepositories(db), clock, settings: { read: () => readSettings(), write: writeSetting } };
    return { ...base, notify: createScheduler(base) };
  });
  return deps;
}

/** catchUp ends with sync(); activations never overlap. */
export function activate(): Promise<void> {
  const run = async () => {
    clock.refreshZone();
    await catchUp(await appDeps());
  };
  queue = queue.then(run).catch((e: unknown) => console.warn('activation failed', e));
  return queue;
}

export function useNotifyActivation(): void {
  useEffect(() => {
    void activate();
    const sub = AppState.addEventListener('change', (s) => s === 'active' && void activate());
    return () => sub.remove();
  }, []);
}
