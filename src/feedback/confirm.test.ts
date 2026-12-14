import * as Audio from 'expo-audio';
import * as Haptics from 'expo-haptics';
import { confirmFeedback, dismissHaptic } from './confirm';

const mockPlayer = { play: jest.fn(), seekTo: jest.fn(async () => {}) };
jest.mock('expo-audio', () => ({ createAudioPlayer: jest.fn(() => mockPlayer), setAudioModeAsync: jest.fn(async () => {}) }));
jest.mock('expo-haptics', () => ({
  notificationAsync: jest.fn(async () => {}), impactAsync: jest.fn(async () => {}),
  NotificationFeedbackType: { Success: 'success' }, ImpactFeedbackStyle: { Medium: 'medium' },
}));

const deps = (confirmSound: boolean) => ({ settings: { read: () => ({ confirmSound }) } }) as never;
beforeEach(() => jest.clearAllMocks());

describe('confirm feedback (TECHNICAL-iOS §14)', () => {
  it('CF-iOS1: sound on → chime requested (silent switch respected) + success haptic', async () => {
    await confirmFeedback(deps(true));
    expect(Audio.setAudioModeAsync).toHaveBeenCalledWith({ playsInSilentMode: false });
    expect(mockPlayer.play).toHaveBeenCalledTimes(1);
    expect(Haptics.notificationAsync).toHaveBeenCalledWith('success');
  });

  it('CF-iOS2: sound off → haptic only', async () => {
    await confirmFeedback(deps(false));
    expect(mockPlayer.play).not.toHaveBeenCalled();
    expect(Audio.setAudioModeAsync).not.toHaveBeenCalled();
    expect(Haptics.notificationAsync).toHaveBeenCalledTimes(1);
  });

  it('dismiss haptic on a completed hold', () => {
    dismissHaptic();
    expect(Haptics.impactAsync).toHaveBeenCalledWith('medium');
  });
});
