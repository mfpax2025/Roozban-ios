/** One viewer page: pinch to zoom, two-finger pan, double-tap to zoom/reset (Reduce Motion: no animation). */
import { Image, useWindowDimensions } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { motion } from '../theme';

export function ZoomableImage({ uri, label }: { uri: string; label: string }) {
  const { width, height } = useWindowDimensions();
  const reduce = useReducedMotion();
  const [scale, saved, x, y, sx, sy] = [useSharedValue(1), useSharedValue(1), useSharedValue(0), useSharedValue(0), useSharedValue(0), useSharedValue(0)];
  const to = (v: number) => { 'worklet'; return withTiming(v, { duration: reduce ? 0 : motion.short4 }); };
  const pinch = Gesture.Pinch()
    .onUpdate((e) => { scale.value = Math.min(Math.max(saved.value * e.scale, 0.8), 5); })
    .onEnd(() => {
      if (scale.value < 1) { scale.value = to(1); x.value = to(0); y.value = to(0); }
      saved.value = Math.max(scale.value, 1);
    });
  const pan = Gesture.Pan().minPointers(2)
    .onStart(() => { sx.value = x.value; sy.value = y.value; })
    .onUpdate((e) => { x.value = sx.value + e.translationX; y.value = sy.value + e.translationY; });
  const toggle = Gesture.Tap().numberOfTaps(2).onEnd(() => {
    const next = saved.value > 1 ? 1 : 2.5;
    scale.value = to(next); saved.value = next;
    if (next === 1) { x.value = to(0); y.value = to(0); }
  });
  const style = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }, { translateY: y.value }, { scale: scale.value }] }));
  return (
    <GestureDetector gesture={Gesture.Simultaneous(pinch, pan, toggle)}>
      <Animated.View style={[{ width, height: height * 0.6, justifyContent: 'center' }, style]}>
        <Image source={{ uri }} resizeMode="contain" accessibilityLabel={label} style={{ width: '100%', height: '100%' }} />
      </Animated.View>
    </GestureDetector>
  );
}
