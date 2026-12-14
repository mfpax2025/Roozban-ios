import { act, renderHook, waitFor } from '@testing-library/react-native';
import { appDeps } from '../../notify/runtime';
import { setLanguage } from '../../i18n/t';
import { NOW_F, seedFixtureF } from '../../../test/fixtures/fixtureF';
import { at, useCaseDeps as makeDeps } from '../../../test/helpers/useCaseDeps';
import { useHome } from './useHome';

jest.mock('expo-router', () => ({ useFocusEffect: (cb: () => void) => jest.requireActual('react').useEffect(cb, [cb]) }));
jest.mock('../../notify/runtime', () => ({ appDeps: jest.fn(), activate: jest.fn(async () => {}) }));
beforeEach(() => setLanguage('fa'));

const setup = async () => {
  const { d } = await makeDeps(NOW_F);
  const f = await seedFixtureF(d);
  (appDeps as jest.Mock).mockResolvedValue(d);
  const hook = await renderHook(() => useHome());
  await waitFor(() => expect(hook.result.current.data).not.toBeNull());
  return { ...hook, f, d };
};
const overdue = (h: { result: { current: ReturnType<typeof useHome> } }) =>
  h.result.current.data!.sections.find((s) => s.id === 'overdue')!.items.map((i) => i.id);

describe('useHome', () => {
  it('LV2: paying P6 removes it from «معوق», shows the undo snackbar; undo brings it back', async () => {
    const h = await setup();
    expect(overdue(h)).toEqual([h.f.p.P4, h.f.p.P5, h.f.p.P6]);
    await act(() => h.result.current.markPaid(h.f.p.P6));
    expect(overdue(h)).toEqual([h.f.p.P4, h.f.p.P5]);
    expect(h.result.current.snack?.message).toBe('پرداخت ثبت شد');
    await act(() => h.result.current.snack!.action!.run());
    expect(overdue(h)).toEqual([h.f.p.P4, h.f.p.P5, h.f.p.P6]);
  });

  it('toggle switches a reminder off; the snooze sheet of a missed financial reminder starts from its due time', async () => {
    const h = await setup();
    await act(() => h.result.current.toggle(h.f.r.R8, false));
    const disabled = h.result.current.data!.sections.find((s) => s.id === 'disabled')!;
    expect(disabled.items.map((i) => i.id)).toEqual([h.f.r.R8]);
    await act(() => h.result.current.openSnooze(h.f.r.R3));
    expect(h.result.current.sheet!.ctx.originalAt).toBe(at('1405-07-20 09:00')); // latest unpaid row P5
    await act(() => h.result.current.confirmSnooze(at('1405-07-25 10:30')));
    expect(h.result.current.snack?.message).toBe('تعویق تا ساعت ۱۰:۳۰');
    expect(h.result.current.sheet).toBeNull();
  });
});
