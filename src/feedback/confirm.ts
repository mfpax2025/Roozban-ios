/** Confirmation feedback (TECHNICAL-iOS §14): success haptic always; the chime when `confirm_sound` is on (muted by the silent switch). */
import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import * as Haptics from 'expo-haptics';
import type { UseCaseDeps } from '../domain/usecase/ports';

let chime: AudioPlayer | null = null;

/** Call only after the alarm loop has stopped (CF-iOS3): it switches the audio mode back to «respect the silent switch». */
export async function confirmFeedback(d: Pick<UseCaseDeps, 'settings'>): Promise<void> {
  void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
  if (!d.settings.read().confirmSound) return;
  try {
    await setAudioModeAsync({ playsInSilentMode: false });
    chime ??= createAudioPlayer(require('../../assets/sounds/confirm_chime.m4a'));
    await chime.seekTo(0);
    chime.play();
  } catch (e) {
    console.warn('confirm chime failed', e);
  }
}

/** Dismiss on the alarm screen: the 1-second hold completed (Android §10.3). */
export const dismissHaptic = (): void => void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
