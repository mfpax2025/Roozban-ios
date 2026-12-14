import { buildSections, type HomeSection } from './sections';
import { NOW_F, seedFixtureF } from '../../../test/fixtures/fixtureF';
import { useCaseDeps as makeDeps } from '../../../test/helpers/useCaseDeps';
import { payment, reminder } from '../../../test/helpers/builders';

const show = (s: HomeSection) => s.items.map((i) => (i.kind === 'payment' ? `P${i.id}:${i.overdueDays}` : `R${i.id}`));

describe('Home sections', () => {
  it('LV1: fixture F — overdue P4 36 d, P5 5 d, P6 2 d · today R5 · upcoming R8, R2, R1, R6, R3 · R4/R7 hidden', async () => {
    const { d } = await makeDeps(NOW_F);
    const f = await seedFixtureF(d);
    const sections = buildSections(await d.repos.reminders.all(), await d.repos.payments.all(), d.clock.now(), d.clock.zone);
    expect(sections.map((s) => s.id)).toEqual(['overdue', 'today', 'upcoming']);
    expect(show(sections[0]!)).toEqual([`P${f.p.P4}:36`, `P${f.p.P5}:5`, `P${f.p.P6}:2`]);
    expect(show(sections[1]!)).toEqual([`R${f.r.R5}`]);
    expect(show(sections[2]!)).toEqual([f.r.R8, f.r.R2, f.r.R1, f.r.R6, f.r.R3].map((id) => `R${id}`));
  });

  it('v1.6 §6.3: finished first, hidden once confirmed; disabled non-financial shown, disabled financial without next hidden', () => {
    const fin = (over = {}) => ({ category: 'INSTALLMENT' as const, amount: 1, bank: '', installmentTotal: 2, installmentsPaidBefore: 2, checkDirection: null, checkNumber: '', sayadId: '', counterparty: '', ...over });
    const done = reminder({ id: 1, finance: fin(), nextTriggerAt: null });
    const confirmed = reminder({ id: 2, finance: fin(), nextTriggerAt: null, completedAt: 5, enabled: false });
    const off = reminder({ id: 3, enabled: false, nextTriggerAt: null });
    const offFin = reminder({ id: 4, enabled: false, nextTriggerAt: null, finance: fin({ installmentTotal: null }) });
    const s = buildSections([done, confirmed, off, offFin], [], 1_700_000_000_000, 'Asia/Tehran');
    expect(s.map((x) => [x.id, show(x)])).toEqual([['finished', ['R1']], ['disabled', ['R3']]]);
  });

  it('keys are "<kind>:<id>" and stay unique for a payment and a reminder with the same id', () => {
    const r = reminder({ id: 3, nextTriggerAt: 1_700_000_100_000 });
    const p = payment({ id: 3, reminderId: 3, dueEpochDay: 0, dueAt: 1 });
    const keys = buildSections([r], [p], 1_700_000_000_000, 'Asia/Tehran').flatMap((s) => s.items.map((i) => i.key));
    expect(keys.sort()).toEqual(['payment:3', 'reminder:3']);
  });
});
