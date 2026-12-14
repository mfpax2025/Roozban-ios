/** Import sizing (Android v1.2 §6.3, IM01–IM07 adapted): long side ≤ 2048, never scaled up. */
export const MAX_LONG_SIDE = 2048;

export interface Size { readonly width: number; readonly height: number }

/** Output size for an (already oriented) image; the other side is `round(other · 2048 / long)`. */
export function fitSize(width: number, height: number): Size {
  const long = Math.max(width, height);
  if (long <= MAX_LONG_SIDE) return { width, height };
  const other = (side: number) => Math.round((side * MAX_LONG_SIDE) / long);
  return width >= height ? { width: MAX_LONG_SIDE, height: other(height) } : { width: other(width), height: MAX_LONG_SIDE };
}
