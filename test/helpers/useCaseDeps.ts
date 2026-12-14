/** Use-case wiring for tests: real SQL in memory, a fixed clock, a counting sync, settings in memory. */
import { createFixedClock } from '../../src/core/clock';
import { epochDayOf, fromLocal, jalaliOf, toLocal } from '../../src/core/zone';
import { migrate } from '../../src/data/migrations';
import { createRepositories } from '../../src/data/repositories';
import { DEFAULT_SETTINGS, type Settings } from '../../src/domain/model/settings';
import type { UseCaseDeps } from '../../src/domain/usecase/ports';
import { memoryDb } from './memoryDb';

export const TEHRAN = 'Asia/Tehran';

/** "1405-07-25" → local epoch day */
export const jd = (s: string) => {
  const [year, month, day] = s.split('-').map(Number) as [number, number, number];
  return epochDayOf({ year, month, day });
};

/** "1405-07-25 10:00" → epoch millis in `zone` */
export const at = (s: string, zone = TEHRAN) => {
  const [d, t] = s.split(' ') as [string, string];
  const [h, m] = t.split(':').map(Number) as [number, number];
  return fromLocal(jd(d), h, m, zone);
};

/** epoch millis → "1405-07-25 10:00" in `zone` */
export const show = (t: number | null, zone = TEHRAN) => {
  if (t === null) return null;
  const l = toLocal(t, zone);
  const j = jalaliOf(l.epochDay);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${j.year}-${p(j.month)}-${p(j.day)} ${p(l.hour)}:${p(l.minute)}`;
};

export async function useCaseDeps(now: string, zone = TEHRAN, settings: Partial<Settings> = {}) {
  const db = memoryDb();
  await migrate(db);
  const clock = createFixedClock(at(now, zone), zone);
  const store: Settings = { ...DEFAULT_SETTINGS, lastZone: zone, ...settings };
  const sync = jest.fn(async () => {});
  const d: UseCaseDeps = {
    repos: createRepositories(db),
    clock,
    notify: { sync },
    settings: {
      read: () => ({ ...store }),
      write: (key, value) => {
        Object.assign(store, { [key]: value });
      },
    },
  };
  return { d, clock, sync, store, setNow: (s: string) => clock.set(at(s, zone)) };
}
