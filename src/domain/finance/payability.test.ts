/**
 * @jest-environment node
 */
import { seedFixtureF, NOW_F } from '../../../test/fixtures/fixtureF';
import { TEHRAN, at, useCaseDeps as makeDeps } from '../../../test/helpers/useCaseDeps';
import { isReminderPayable, isRowPayable } from './payability';

async function fixture() {
  const { d } = await makeDeps(NOW_F);
  const ids = await seedFixtureF(d);
  const rem = async (ref: keyof typeof ids.r) => (await d.repos.reminders.get(ids.r[ref]))!;
  const row = async (ref: keyof typeof ids.p) => (await d.repos.payments.get(ids.p[ref]))!;
  return { rem, row };
}
const now = at(NOW_F);

describe('payability PY01–PY08 (Android v1.2 §7.1, fixture F, now 1405-07-25 10:00)', () => {
  it('PY01: P4, P5, P6 (overdue rows) → payable', async () => {
    const { row } = await fixture();
    for (const p of ['P4', 'P5', 'P6'] as const) expect(isRowPayable(await row(p), now, TEHRAN)).toBe(true);
  });

  it('PAID rows are not payable', async () => {
    const { row } = await fixture();
    expect(isRowPayable(await row('P2'), now, TEHRAN)).toBe(false);
  });

  it('an UNPAID row due after today is not payable', async () => {
    const { row } = await fixture();
    expect(isRowPayable({ ...(await row('P6')), dueEpochDay: 99_999 }, now, TEHRAN)).toBe(false);
  });

  it('PY02: R5 (next today 12:00) → payable', async () => {
    expect(isReminderPayable(await (await fixture()).rem('R5'), now, TEHRAN)).toBe(true);
  });

  it('PY03: R1 (next 1405-08-01) → not payable', async () => {
    expect(isReminderPayable(await (await fixture()).rem('R1'), now, TEHRAN)).toBe(false);
  });

  it('PY04: R2 (next 1405-07-30) at now → not payable', async () => {
    expect(isReminderPayable(await (await fixture()).rem('R2'), now, TEHRAN)).toBe(false);
  });

  it('PY05: R2 at 1405-07-29 23:59 → not payable', async () => {
    expect(isReminderPayable(await (await fixture()).rem('R2'), at('1405-07-29 23:59'), TEHRAN)).toBe(false);
  });

  it('PY06: R2 at 1405-07-30 00:00 → payable', async () => {
    expect(isReminderPayable(await (await fixture()).rem('R2'), at('1405-07-30 00:00'), TEHRAN)).toBe(true);
  });

  it('PY07: R6 received (next 1405-08-05) → not payable', async () => {
    expect(isReminderPayable(await (await fixture()).rem('R6'), now, TEHRAN)).toBe(false);
  });

  it('PY08: R5 disabled by the user → not payable', async () => {
    const r5 = await (await fixture()).rem('R5');
    expect(isReminderPayable({ ...r5, enabled: false }, now, TEHRAN)).toBe(false);
  });

  it('non-financial or finished (next null) reminders are not payable', async () => {
    const { rem } = await fixture();
    expect(isReminderPayable({ ...(await rem('R8')), nextTriggerAt: at('1405-07-25 20:00') }, now, TEHRAN)).toBe(false);
    expect(isReminderPayable(await rem('R4'), now, TEHRAN)).toBe(false);
  });
});
