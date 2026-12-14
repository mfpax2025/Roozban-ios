/** Default stand-ins for native feedback modules (Jest setupFiles); a test mocks them itself to assert calls. */
jest.mock('expo-audio', () => ({
  useAudioPlayer: () => ({ play: () => {}, pause: () => {}, loop: false }),
  createAudioPlayer: () => ({ play: () => {}, seekTo: async () => {} }),
  setAudioModeAsync: async () => {},
}));
jest.mock('expo-haptics', () => ({
  notificationAsync: async () => {}, impactAsync: async () => {},
  NotificationFeedbackType: { Success: 'success' }, ImpactFeedbackStyle: { Medium: 'medium' },
}));
