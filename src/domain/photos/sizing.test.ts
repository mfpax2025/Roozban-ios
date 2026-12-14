import { fitSize } from './sizing';

// Android v1.2 §6.3 IM01–IM07, adapted (TECHNICAL-iOS §11): the iOS decoder applies orientation and
// subsampling itself, so the sample column has no iOS counterpart; the output sizes are the truth.
describe('fitSize (IM01–IM07 adapted: long side ≤ 2048)', () => {
  it.each([
    ['IM01', 4000, 3000, 2048, 1536],
    ['IM02', 8000, 6000, 2048, 1536],
    ['IM03', 12000, 9000, 2048, 1536],
    ['IM04', 1600, 1200, 1600, 1200],
    ['IM05', 3000, 4000, 1536, 2048],
    ['IM06 (decoded portrait after rotation)', 3000, 4000, 1536, 2048],
    ['IM07', 2048, 100, 2048, 100],
  ])('%s: %i×%i → %i×%i', (_id, w, h, ow, oh) => {
    expect(fitSize(w, h)).toEqual({ width: ow, height: oh });
  });

  it('square and rounding: 4096×4096 → 2048×2048; 3000×2001 → 2048×1366', () => {
    expect(fitSize(4096, 4096)).toEqual({ width: 2048, height: 2048 });
    expect(fitSize(3000, 2001)).toEqual({ width: 2048, height: 1366 });
  });
});
