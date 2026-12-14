/**
 * @jest-environment node
 */
import { finance, reminder } from '../../../test/helpers/builders';
import { TEHRAN, at, useCaseDeps } from '../../../test/helpers/useCaseDeps';
import { DEFAULT_SETTINGS } from '../model/settings';
import { planNotifications } from '../../notify/plan';
import { catchUp } from './catchUp';
import type { UseCaseDeps } from './ports';

const ISTANBUL = 'Europe/Istanbul';

/** Rent, Monthly 1 09:00, next 1405-08-01 09:00 Tehran → notice 1405-07-30 09:00 Tehran. */
const addRent = (d: UseCaseDeps) =>
  d.repos.reminders.save(
    reminder({ id: 0, title: 'اجاره', time: { hour: 9, minute: 0 }, recurrence: { kind: 'MONTHLY', dayOfMonth: 1 },
      nextTriggerAt: at('1405-08-01 09:00'), finance: finance({ category: 'RENT', amount: 100 }) }),
  );

describe('catch-up: shown notices stay sent (v1.3 ALIGNMENT #3)', () => {
  it('after the notice time iOS showed it → preNoticeSentFor = the pending occurrence', async () => {
    const { d } = await useCaseDeps('1405-07-30 09:10');
    const id = await addRent(d);
    await catchUp(d);
    expect((await d.repos.reminders.get(id))!.preNoticeSentFor).toBe(at('1405-08-01 09:00'));
  });

  it('before the notice time → not sent', async () => {
    const { d } = await useCaseDeps('1405-07-30 08:59');
    const id = await addRent(d);
    await catchUp(d);
    expect((await d.repos.reminders.get(id))!.preNoticeSentFor).toBeNull();
  });

  it('zone change Tehran → Istanbul after the notice was shown → no second notice', async () => {
    // 1405-07-30 09:10 Tehran = 08:40 Istanbul; the moved notice (09:00 Istanbul) would be in the future.
    const { d } = await useCaseDeps('1405-07-30 08:40', ISTANBUL, { lastZone: TEHRAN });
    const id = await addRent(d);
    await catchUp(d);
    const r = (await d.repos.reminders.get(id))!;
    expect(r.nextTriggerAt).toBe(at('1405-08-01 09:00', ISTANBUL));
    expect(r.preNoticeSentFor).toBe(r.nextTriggerAt);
    const ps = planNotifications([r], [], DEFAULT_SETTINGS, d.clock.now(), ISTANBUL);
    expect(ps.some((p) => p.kind === 'notice' && p.time < at('1405-08-01 09:00', ISTANBUL))).toBe(false);
  });
});
