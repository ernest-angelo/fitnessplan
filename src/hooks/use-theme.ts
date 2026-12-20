import { useTheme as useAppTheme } from '@/context/ThemeContext';

export function useTheme() {
  return useAppTheme().theme;
}
