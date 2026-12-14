/**
 * @jest-environment node
 */
import { NOW_F, seedFixtureF } from '../../../test/fixtures/fixtureF';
import { seedFixtureFPlus } from '../../../test/fixtures/fixtureFPlus';
import { NOW_G, fixtureG } from '../../../test/fixtures/fixtureG';
import { TEHRAN, at, useCaseDeps as makeDeps } from '../../../test/helpers/useCaseDeps';
import type { FinCategory } from '../model/finance';
import { markPaid } from '../usecase/ledger';
import { type ArchiveReport, type YearMonth, archiveReport, defaultRange } from './archiveReport';

const ALL = new Set<FinCategory>();
const months = (r: ArchiveReport) => r.months.map((m) => [`${m.year}-${m.month}`, m.total]);

async function fPlus(now = NOW_F) {
  const { d } = await makeDeps(now);
  const ids = await seedFixtureFPlus(d);
  const report = async (range?: { from: YearMonth; to: YearMonth }, cats = ALL) => {
    const rows = await d.repos.payments.all();
    const { from, to } = range ?? defaultRange(rows, d.clock.now(), TEHRAN);
    return archiveReport(rows, from, to, cats, TEHRAN);
  };
  return { d, ids, report };
}

describe('archiveReport on fixture F+ (Android v1.3 §7.3)', () => {
  it('AR01: default state', async () => {
    const { report } = await fPlus();
    const r = await report();
    expect([r.from, r.to]).toEqual([{ year: 1405, month: 3 }, { year: 1405, month: 8 }]);
    expect(months(r)).toEqual([
      ['1405-8', 15_000_000], ['1405-7', 15_000_000], ['1405-6', 19_620_000], ['1405-5', 0], ['1405-4', 0],
      ['1405-3', 15_000_000],
    ]);
    expect(r).toMatchObject({
      total: 64_620_000, count: 6, lateCount: 1, receivedTotal: 0, receivedCount: 0,
      byCategory: { RENT: 60_000_000, INSTALLMENT: 4_200_000, GENERAL: 420_000, CHECK: 0 },
    });
    expect(r.months[3]!.rows).toEqual([]);
  });

  it('AR02: no PAID rows → this month only, empty', () => {
    const range = defaultRange([], at('1405-07-25 10:00'), TEHRAN);
    expect(range).toEqual({ from: { year: 1405, month: 7 }, to: { year: 1405, month: 7 } });
    const r = archiveReport([], range.from, range.to, ALL, TEHRAN);
    expect(months(r)).toEqual([['1405-7', 0]]);
    expect(r.count).toBe(0);
  });

  it('AR03: P5 paid later appears in Mehr (state recomputed from the rows)', async () => {
    const { d, ids, report } = await fPlus();
    const before = await report();
    await markPaid(d, ids.p.P5);
    const after = await report();
    expect(after.total - before.total).toBe(8_500_000);
    expect(after.months.find((m) => m.month === 7)!.rows.map((p) => p.id)).toEqual([ids.p.P5, ids.p.P2]);
    expect(after.lateCount).toBe(2);
  });

  it('AR04: P4 (due Shahrivar) paid → in Shahrivar', async () => {
    const { d, ids, report } = await fPlus();
    await markPaid(d, ids.p.P4);
    const r = await report();
    expect(r.months.find((m) => m.month === 6)!.rows.map((p) => p.id)).toContain(ids.p.P4);
    expect(r.months.find((m) => m.month === 6)!.total).toBe(28_120_000);
  });

  it('AR05: empty category set = all four categories', async () => {
    const { report } = await fPlus();
    const all = await report();
    const four = await report(undefined, new Set<FinCategory>(['INSTALLMENT', 'CHECK', 'RENT', 'GENERAL']));
    expect({ ...four, categories: ALL }).toEqual(all);
  });

  it('AR06: narrowed to Mehr 1405 → only Mehr rows', async () => {
    const { d, ids, report } = await fPlus();
    const mehr = { year: 1405, month: 7 };
    expect((await report({ from: mehr, to: mehr })).months.map((m) => m.rows.map((p) => p.id))).toEqual([[ids.p.P2]]);
    await markPaid(d, ids.p.P5);
    await markPaid(d, ids.p.P6);
    expect((await report({ from: mehr, to: mehr })).months[0]!.rows.map((p) => p.id)).toEqual([ids.p.P6, ids.p.P5, ids.p.P2]);
  });
});

describe('archiveReport on fixture F (Android v1.1 §7.1)', () => {
  it('Mordad–Mehr 1405, all categories; CHECK only → empty', async () => {
    const { d } = await makeDeps('1405-07-25 10:00');
    await seedFixtureF(d);
    const rows = await d.repos.payments.all();
    const r = archiveReport(rows, { year: 1405, month: 5 }, { year: 1405, month: 7 }, ALL, TEHRAN);
    expect(months(r)).toEqual([['1405-7', 15_000_000], ['1405-6', 19_620_000], ['1405-5', 0]]);
    expect(r).toMatchObject({
      total: 34_620_000, count: 4, lateCount: 1, receivedTotal: 0,
      byCategory: { RENT: 30_000_000, INSTALLMENT: 4_200_000, GENERAL: 420_000, CHECK: 0 },
    });
    const checks = archiveReport(rows, { year: 1405, month: 5 }, { year: 1405, month: 7 }, new Set(['CHECK']), TEHRAN);
    expect(checks.count + checks.receivedCount).toBe(0);
  });
});

describe('archiveReport on fixture G (Android v1.4 §12)', () => {
  it('Mehr–Aban 1405 totals', () => {
    const rows = fixtureG();
    expect(defaultRange(rows, at(NOW_G), TEHRAN)).toEqual({ from: { year: 1405, month: 7 }, to: { year: 1405, month: 8 } });
    const r = archiveReport(rows, { year: 1405, month: 7 }, { year: 1405, month: 8 }, ALL, TEHRAN);
    expect(months(r)).toEqual([['1405-8', 26_900_000], ['1405-7', 19_200_000]]);
    expect(r).toMatchObject({
      total: 46_100_000, count: 4, lateCount: 1, receivedTotal: 18_000_000, receivedCount: 1,
      byCategory: { INSTALLMENT: 16_100_000, RENT: 30_000_000, CHECK: 0, GENERAL: 0 },
    });
    expect(r.months[0]!.rows.map((p) => p.id)).toEqual([1, 3, 2]);
  });
});
