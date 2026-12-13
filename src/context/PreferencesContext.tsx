import React, { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useState } from 'react';

export type ThemeMode = 'light' | 'dark';
export type UiLanguage = 'ru' | 'en';

const THEME_STORAGE_KEY = 'lexisbridge_theme_v1';
const LANG_STORAGE_KEY = 'lexisbridge_lang_v1';

interface PreferencesContextValue {
  theme: ThemeMode;
  lang: UiLanguage;
  setTheme: (next: ThemeMode) => void;
  toggleTheme: () => void;
  setLang: (next: UiLanguage) => void;
  toggleLang: () => void;
  pick: <T,>(ruValue: T, enValue: T) => T;
}

const PreferencesContext = createContext<PreferencesContextValue | null>(null);

function getInitialTheme(): ThemeMode {
  if (typeof window === 'undefined') return 'light';
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {
    // ignore storage access issues
  }
  return 'light';
}

function getInitialLang(): UiLanguage {
  if (typeof window === 'undefined') return 'ru';
  try {
    const saved = window.localStorage.getItem(LANG_STORAGE_KEY);
    if (saved === 'en' || saved === 'ru') return saved;
  } catch {
    // ignore storage access issues
  }
  return 'ru';
}

export function PreferencesProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<ThemeMode>(getInitialTheme);
  const [lang, setLangState] = useState<UiLanguage>(getInitialLang);

  useLayoutEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', theme === 'dark');
    root.style.colorScheme = theme;
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // ignore
    }
  }, [theme]);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.title =
      lang === 'en'
        ? 'LexisBridge B2 — Upper-Intermediate English Studio'
        : 'LexisBridge B2 — Студия изучения английского A2–B1 → B2';
    try {
      window.localStorage.setItem(LANG_STORAGE_KEY, lang);
    } catch {
      // ignore
    }
  }, [lang]);

  const setTheme = useCallback((next: ThemeMode) => setThemeState(next), []);
  const toggleTheme = useCallback(
    () => setThemeState((prev) => (prev === 'light' ? 'dark' : 'light')),
    [],
  );

  const setLang = useCallback((next: UiLanguage) => setLangState(next), []);
  const toggleLang = useCallback(
    () => setLangState((prev) => (prev === 'ru' ? 'en' : 'ru')),
    [],
  );

  const pick = useCallback(
    <T,>(ruValue: T, enValue: T): T => (lang === 'en' ? enValue : ruValue),
    [lang],
  );

  const value = useMemo(
    () => ({
      theme,
      lang,
      setTheme,
      toggleTheme,
      setLang,
      toggleLang,
      pick,
    }),
    [theme, lang, setTheme, toggleTheme, setLang, toggleLang, pick],
  );

  return <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>;
}

export function usePreferences(): PreferencesContextValue {
  const ctx = useContext(PreferencesContext);
  if (!ctx) {
    throw new Error('usePreferences must be used within PreferencesProvider');
  }
  return ctx;
}
