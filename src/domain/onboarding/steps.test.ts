import { advance, allGranted, back, computeSteps, marksDone, start } from './steps';

const none = { notifications: false, photosSave: false };
const all = { notifications: true, photosSave: true };

describe('onboarding steps (OI01–OI06)', () => {
  it('OI01: nothing granted, INTERNAL storage → [NOTIFICATIONS], one step', () => {
    const steps = computeSteps('INTERNAL', none);
    expect(steps).toEqual(['NOTIFICATIONS']);
    expect(advance(start(steps), none)).toEqual({ kind: 'finish' });
  });

  it('OI02: GALLERY adds PHOTOS_SAVE', () => {
    expect(computeSteps('GALLERY', none)).toEqual(['NOTIFICATIONS', 'PHOTOS_SAVE']);
    expect(computeSteps('GALLERY', { notifications: true, photosSave: false })).toEqual(['PHOTOS_SAVE']);
  });

  it('OI03: a denial never ends early — the next step is shown, only the last step finishes', () => {
    const flow = start(computeSteps('GALLERY', none));
    expect(advance(flow, none)).toEqual({ kind: 'step', index: 1 }); // denied grants unchanged
    expect(advance({ ...flow, index: 1 }, none)).toEqual({ kind: 'finish' });
  });

  it('a step granted meanwhile is skipped; the list stays frozen', () => {
    const flow = start(['NOTIFICATIONS', 'PHOTOS_SAVE']);
    expect(advance(flow, { notifications: false, photosSave: true })).toEqual({ kind: 'finish' });
  });

  it('OI04: everything granted → no steps, completes at once', () => {
    expect(computeSteps('GALLERY', all)).toEqual([]);
    expect(allGranted([])).toBe(true);
    expect(marksDone('first', { kind: 'finish' })).toBe(true);
  });

  it('OI05: re-check with nothing missing → all-granted dialog', () => {
    expect(allGranted(computeSteps('GALLERY', all))).toBe(true);
    expect(allGranted(['NOTIFICATIONS'])).toBe(false);
  });

  it('OI06: re-check never marks done; back on step 1 exits; back on step 2 goes to 1', () => {
    expect(marksDone('recheck', { kind: 'finish' })).toBe(false);
    expect(marksDone('first', { kind: 'exit' })).toBe(false);
    const flow = start(['NOTIFICATIONS', 'PHOTOS_SAVE']);
    expect(back(flow)).toEqual({ kind: 'exit' });
    expect(back({ ...flow, index: 1 })).toEqual({ kind: 'step', index: 0 });
  });
});
