/** Decorative motion pieces (Android v1.5 §6): fade/slide in, bar grow, segment fill, bell pulse. Reduce Motion → final values at once. */
import { useEffect, useState, type ReactNode } from 'react';
import { Animated, Easing, View } from 'react-native';
import { motion, shapes, useReduceMotion } from '../theme';

type Curve = readonly [number, number, number, number];
const easing = (c: Curve) => Easing.bezier(...c);
const run = (v: Animated.Value, toValue: number, duration: number, curve: Curve) =>
  Animated.timing(v, { toValue, duration, easing: easing(curve), useNativeDriver: false });

/** Fades in (and slides `slide` px along the inline axis) when mounted; key it to replay on change. */
export function EnterView({ slide = 0, children }: { slide?: number; children: ReactNode }) {
  const reduce = useReduceMotion();
  const [v] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (reduce) return;
    const a = run(v, 1, motion.medium2, motion.emphasizedDecelerate);
    a.start();
    return () => a.stop();
  }, [v, reduce]);
  if (reduce) return <View style={{ flex: 1 }}>{children}</View>;
  const translateX = v.interpolate({ inputRange: [0, 1], outputRange: [slide, 0] });
  return <Animated.View style={{ flex: 1, opacity: v, transform: [{ translateX }] }}>{children}</Animated.View>;
}

/** A bar that grows from 0 to `fraction` (0..1) of its track's width. */
export function GrowBar({ fraction, height, color }: { fraction: number; height: number; color: string }) {
  const reduce = useReduceMotion();
  const [v] = useState(() => new Animated.Value(0));
  const target = Math.max(0, Math.min(1, fraction));
  useEffect(() => {
    if (reduce) return;
    const a = run(v, target, motion.medium2, motion.emphasized);
    a.start();
    return () => a.stop();
  }, [v, target, reduce]);
  const style = { height, borderRadius: shapes.pill, backgroundColor: color };
  if (reduce) return <View testID="grow-bar" style={[style, { width: `${Math.round(target * 100)}%` }]} />;
  const width = v.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'], extrapolate: 'clamp' });
  return <Animated.View testID="grow-bar" style={[style, { width }]} />;
}

/** Selected-segment background that fades in over the segment (absolute fill). */
export function Fill({ on, color }: { on: boolean; color: string }) {
  const reduce = useReduceMotion();
  const [v] = useState(() => new Animated.Value(on ? 1 : 0));
  useEffect(() => {
    if (reduce) { v.setValue(on ? 1 : 0); return; }
    const a = run(v, on ? 1 : 0, motion.short4, motion.emphasized);
    a.start();
    return () => a.stop();
  }, [v, on, reduce]);
  return <Animated.View pointerEvents="none" testID="fill" style={{ position: 'absolute', top: 0, bottom: 0, start: 0, end: 0, backgroundColor: color, opacity: v }} />;
}

/** Slow scale pulse (alarm bell); static when Reduce Motion is on. */
export function Pulse({ children }: { children: ReactNode }) {
  const reduce = useReduceMotion();
  const [v] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (reduce) return;
    const a = Animated.loop(Animated.sequence([run(v, 1, motion.medium2 * 3, motion.emphasized), run(v, 0, motion.medium2 * 3, motion.emphasized)]));
    a.start();
    return () => a.stop();
  }, [v, reduce]);
  if (reduce) return <View>{children}</View>;
  return <Animated.View style={{ transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [1, 1.1] }) }] }}>{children}</Animated.View>;
}
