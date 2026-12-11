import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

export default function ThemeToggle() {
  const { resolvedTheme, preference, toggleTheme } = useTheme();
  const isDark = resolvedTheme === 'dark';

  return (
    <button
      type="button"
      onClick={toggleTheme}
      className="btn btn-secondary btn-sm"
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      title={`Theme: ${resolvedTheme} (${preference === 'system' ? 'Auto' : 'Pinned'})`}
      style={{ borderRadius: '999px', paddingInline: '0.85rem' }}
    >
      {isDark ? <Sun size={16} aria-hidden="true" /> : <Moon size={16} aria-hidden="true" />}
      <span>{isDark ? 'Light' : 'Dark'}</span>
    </button>
  );
}
