/** Onboarding step logic (TECHNICAL-iOS §10, Android v1.3 §5.3): pure — permission status is passed in. */
import type { PhotoStorage } from '../model/settings';

export type Step = 'NOTIFICATIONS' | 'PHOTOS_SAVE';
export type Mode = 'first' | 'recheck';
export interface Grants {
  readonly notifications: boolean;
  readonly photosSave: boolean;
}
export interface Flow {
  readonly steps: readonly Step[]; // frozen when the flow starts
  readonly index: number;
}
export type Move = { readonly kind: 'step'; readonly index: number } | { readonly kind: 'finish' } | { readonly kind: 'exit' };

const granted = (step: Step | undefined, g: Grants): boolean => (step === 'NOTIFICATIONS' ? g.notifications : g.photosSave);

/** The list is computed once from what is missing now (OI01, OI02). */
export function computeSteps(photoStorage: PhotoStorage, g: Grants): Step[] {
  const steps: Step[] = [];
  if (!g.notifications) steps.push('NOTIFICATIONS');
  if (photoStorage === 'GALLERY' && !g.photosSave) steps.push('PHOTOS_SAVE');
  return steps;
}

export const start = (steps: readonly Step[]): Flow => ({ steps, index: 0 });

/** Any outcome of a step (granted, denied, later, settings) moves on; steps granted meanwhile are skipped (OI03). */
export function advance(flow: Flow, g: Grants): Move {
  let i = flow.index + 1;
  while (i < flow.steps.length && granted(flow.steps[i], g)) i += 1;
  return i < flow.steps.length ? { kind: 'step', index: i } : { kind: 'finish' };
}

/** Back = previous step; on the first step the flow is left (first mode: the app; re-check: Settings) (OI06). */
export const back = (flow: Flow): Move => (flow.index > 0 ? { kind: 'step', index: flow.index - 1 } : { kind: 'exit' });

/** Only a finished first run writes `onboarding_done`; re-check never does (OI06). */
export const marksDone = (mode: Mode, move: Move): boolean => mode === 'first' && move.kind === 'finish';

/** Re-check with nothing missing shows the all-granted dialog (OI05). */
export const allGranted = (steps: readonly Step[]): boolean => steps.length === 0;
