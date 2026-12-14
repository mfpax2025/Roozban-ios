/** Alarm loop (TECHNICAL-iOS §8): sound (silent switch ignored) + ~1 s vibration; stops on stop() or after 60 s. */
import { setAudioModeAsync, useAudioPlayer } from 'expo-audio';
import { useCallback, useEffect, useRef } from 'react';
import { Vibration } from 'react-native';

export const RING_MS = 60_000;

/** `sound`: null while the reminder loads, false for a silent reminder (vibration only). */
export function useAlarmLoop(sound: boolean | null): () => void {
  const player = useAudioPlayer(require('../../../assets/sounds/alarm_loop.m4a'));
  const stopped = useRef(false);
  const stop = useCallback(() => {
    stopped.current = true;
    player.pause();
    Vibration.cancel();
  }, [player]);
  useEffect(() => {
    if (sound === null || stopped.current) return;
    if (sound) {
      void setAudioModeAsync({ playsInSilentMode: true }).then(() => {
        if (stopped.current) return;
        player.loop = true;
        player.play();
      });
    }
    Vibration.vibrate(1000, true);
    const timer = setTimeout(stop, RING_MS);
    return () => {
      clearTimeout(timer);
      stop();
    };
  }, [sound, player, stop]);
  return stop;
}
