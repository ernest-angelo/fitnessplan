import AsyncStorage from '@react-native-async-storage/async-storage';
import { themes, type ThemeColors } from '@/constants/theme';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';

export type ThemePreference = 'light' | 'dark' | 'system';
export type ResolvedThemeMode = 'light' | 'dark';

type ThemeContextValue = {
  theme: ThemeColors;
  mode: ResolvedThemeMode;
  preference: ThemePreference;
  isDark: boolean;
  setThemePreference: (pref: ThemePreference) => void;
  toggleTheme: () => void;
};

const STORAGE_KEY = 'fitnessplan_theme_preference';

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const systemScheme = useColorScheme();
  const [preference, setPreference] = useState<ThemePreference>('system');

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(STORAGE_KEY)
      .then((stored) => {
        if (!active) return;
        if (stored === 'light' || stored === 'dark' || stored === 'system') {
          setPreference(stored);
        }
      })
      .catch((err) => {
        console.error('[ThemeProvider] Failed to load theme preference:', err);
      });
    return () => {
      active = false;
    };
  }, []);

  const setThemePreference = useCallback((pref: ThemePreference) => {
    setPreference(pref);
    AsyncStorage.setItem(STORAGE_KEY, pref).catch((err) => {
      console.error('[ThemeProvider] Failed to save theme preference:', err);
    });
  }, []);

  const mode: ResolvedThemeMode =
    preference === 'system' ? (systemScheme === 'dark' ? 'dark' : 'light') : preference;

  const toggleTheme = useCallback(() => {
    const next: ThemePreference = mode === 'dark' ? 'light' : 'dark';
    setThemePreference(next);
  }, [mode, setThemePreference]);

  const value = useMemo<ThemeContextValue>(
    () => ({
      theme: themes[mode],
      mode,
      preference,
      isDark: mode === 'dark',
      setThemePreference,
      toggleTheme,
    }),
    [mode, preference, setThemePreference, toggleTheme]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return ctx;
}
