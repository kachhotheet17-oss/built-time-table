import { createContext, useContext, useEffect, useState } from 'react';

const ThemeContext = createContext(null);

function getSystemDark() {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches;
}

export function ThemeProvider({ children }) {
  // 'system' | 'light' | 'dark'
  const [preference, setPreference] = useState(() => {
    try {
      const saved = localStorage.getItem('color-scheme');
      return saved === 'light' || saved === 'dark' ? saved : 'system';
    } catch {
      return 'system';
    }
  });

  const [systemDark, setSystemDark] = useState(getSystemDark);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (e) => setSystemDark(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  // Sync cross-tab changes
  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === 'color-scheme') {
        setPreference(e.newValue === 'light' || e.newValue === 'dark' ? e.newValue : 'system');
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const resolvedTheme = preference === 'system' ? (systemDark ? 'dark' : 'light') : preference;

  useEffect(() => {
    const meta = document.querySelector('meta[name="color-scheme"]');
    if (meta) {
      meta.content = preference === 'system' ? 'light dark' : preference;
    }
    if (preference === 'system') {
      delete document.documentElement.dataset.theme;
      try {
        localStorage.removeItem('color-scheme');
      } catch {}
    } else {
      document.documentElement.dataset.theme = preference;
      try {
        localStorage.setItem('color-scheme', preference);
      } catch {}
    }
  }, [preference]);

  const toggleTheme = () => {
    const target = resolvedTheme === 'dark' ? 'light' : 'dark';
    const currentSys = getSystemDark() ? 'dark' : 'light';
    // Revert to system when target matches OS preference (per Modern Web Guidance)
    setPreference(target === currentSys ? 'system' : target);
  };

  return (
    <ThemeContext.Provider value={{ preference, resolvedTheme, setPreference, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used inside ThemeProvider');
  return ctx;
}
