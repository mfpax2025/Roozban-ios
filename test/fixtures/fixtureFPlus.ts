/** Fixture F+ — Android v1.3 §7.3: fixture F plus P8 and P9 of R1 (archive tests only). */
import type { UseCaseDeps } from '../../src/domain/usecase/ports';
import { at, jd } from '../helpers/useCaseDeps';
import { type FixtureF, seedFixtureF } from './fixtureF';

export async function seedFixtureFPlus(d: UseCaseDeps): Promise<FixtureF & { p8: number; p9: number }> {
  const f = await seedFixtureF(d);
  const p2 = (await d.repos.payments.get(f.p.P2))!;
  const row = (due: string, paid: string) =>
    d.repos.payments.save({ ...p2, id: 0, dueAt: at(due), dueEpochDay: jd(due.split(' ')[0]!), paidAt: at(paid) });
  return { ...f, p8: await row('1405-03-01 09:00', '1405-03-01 09:30'), p9: await row('1405-08-01 09:00', '1405-07-20 12:00') };
}
