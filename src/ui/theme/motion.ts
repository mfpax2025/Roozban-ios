// Android v1.5 §6.1 — durations in ms and Material easing control points.
export const motion = {
  short2: 100,
  short3: 150,
  short4: 200,
  medium1: 250,
  medium2: 300,
  paidCommitDelay: 350,
  emphasized: [0.2, 0, 0, 1],
  emphasizedDecelerate: [0.05, 0.7, 0.1, 1],
  emphasizedAccelerate: [0.3, 0, 0.8, 0.15],
} as const;

/** Reduce Motion: decorative motion is skipped and Paid commits at once. */
export const paidDelay = (reduceMotion: boolean): number => (reduceMotion ? 0 : motion.paidCommitDelay);
