import { useCallback, useEffect, useState } from 'react';
import { safeStorageGet, safeStorageSet } from '../lib/storage';

interface ThemeState {
  isDark: boolean;
  fromQuery: boolean;
}

function getInitialThemeState(): ThemeState {
  const params =
    typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
  const themeParam = params?.get('theme');
  if (themeParam === 'light') {
    return { isDark: false, fromQuery: true };
  }
  if (themeParam === 'dark') {
    return { isDark: true, fromQuery: true };
  }
  const saved = safeStorageGet('theme');
  if (saved === 'dark') return { isDark: true, fromQuery: false };
  if (saved === 'light') return { isDark: false, fromQuery: false };
  const prefersDark =
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-color-scheme: dark)').matches
      : false;
  return { isDark: prefersDark, fromQuery: false };
}

export function useDarkMode() {
  const [themeState, setThemeState] = useState<ThemeState>(getInitialThemeState);
  const { isDark, fromQuery } = themeState;

  useEffect(() => {
    const root = window.document.documentElement;
    const themeColor = isDark ? '#09090b' : '#ffffff';

    if (isDark) {
      root.classList.add('dark');
      root.style.colorScheme = 'dark';
    } else {
      root.classList.remove('dark');
      root.style.colorScheme = 'light';
    }

    if (!fromQuery) {
      safeStorageSet('theme', isDark ? 'dark' : 'light');
    }

    const metaThemeColors = document.querySelectorAll('meta[name="theme-color"]');
    metaThemeColors.forEach((meta) => {
      meta.removeAttribute('media');
      meta.setAttribute('content', themeColor);
    });
  }, [isDark, fromQuery]);

  const toggleDarkMode = useCallback(() => {
    setThemeState((prev) => ({ isDark: !prev.isDark, fromQuery: false }));
  }, []);

  return { isDark, toggleDarkMode };
}
