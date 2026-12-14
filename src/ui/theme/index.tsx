import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';
import { darkColors, lightColors, type Colors } from './colors';

export type ThemeMode = 'SYSTEM' | 'LIGHT' | 'DARK';

export const resolveScheme = (mode: ThemeMode, system: string | null | undefined): 'light' | 'dark' =>
  mode === 'LIGHT' ? 'light' : mode === 'DARK' ? 'dark' : system === 'dark' ? 'dark' : 'light';

type ThemeValue = { colors: Colors; scheme: 'light' | 'dark'; mode: ThemeMode; setMode: (m: ThemeMode) => void };
const ThemeContext = createContext<ThemeValue | null>(null);

export function ThemeProvider({ initialMode = 'SYSTEM', children }: { initialMode?: ThemeMode; children: ReactNode }) {
  const [mode, setMode] = useState<ThemeMode>(initialMode);
  const system = useColorScheme();
  const value = useMemo<ThemeValue>(() => {
    const scheme = resolveScheme(mode, system);
    return { scheme, mode, setMode, colors: scheme === 'dark' ? darkColors : lightColors };
  }, [mode, system]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeValue {
  const v = useContext(ThemeContext);
  if (!v) throw new Error('useTheme outside ThemeProvider');
  return v;
}

export { typography, fontFiles } from './typography';
export { shapes, spacing } from './shapes';
export { motion, paidDelay } from './motion';
export { useReduceMotion } from './useReduceMotion';
export type { Colors } from './colors';
