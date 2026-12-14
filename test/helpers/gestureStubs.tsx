/** Jest stand-in for react-native-gesture-handler and react-native-reanimated (their worklet runtime is native-only). */
import type { ReactNode } from 'react';
import { View } from 'react-native';

export const GestureHandlerRootView = View;
export const GestureDetector = ({ children }: { children: ReactNode }) => children;
const chain: object = new Proxy(() => chain, { get: () => chain });
export const Gesture = { Pinch: () => chain, Pan: () => chain, Tap: () => chain, Simultaneous: () => chain };

export const useSharedValue = <T,>(value: T) => ({ value });
export const useAnimatedStyle = (f: () => object) => f();
export const useReducedMotion = () => false;
export const withTiming = <T,>(v: T) => v;
export default { View };
