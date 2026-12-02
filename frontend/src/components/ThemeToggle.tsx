import { Monitor, Moon, Sun } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { getNextThemePreference, type ThemePreference } from '../lib/theme-storage';

const LABELS: Record<ThemePreference, string> = {
  light: 'Light',
  dark: 'Dark',
  system: 'System',
};

export function ThemeToggle() {
  const { preference, resolvedTheme, cycleTheme } = useTheme();
  const next = getNextThemePreference(preference);
  const label = LABELS[preference];
  const nextLabel = LABELS[next];

  const statusDetail =
    preference === 'system'
      ? `System (${LABELS[resolvedTheme]})`
      : label;

  const ariaLabel = `Theme: ${statusDetail}. Switch to ${nextLabel} theme.`;

  return (
    <button
      type="button"
      className="theme-toggle"
      onClick={cycleTheme}
      aria-label={ariaLabel}
      title={`${statusDetail} — click for ${nextLabel}`}
      data-theme-preference={preference}
    >
      {preference === 'light' && (
        <Sun size={14} className="theme-toggle-icon" aria-hidden="true" />
      )}
      {preference === 'dark' && (
        <Moon size={14} className="theme-toggle-icon" aria-hidden="true" />
      )}
      {preference === 'system' && (
        <Monitor size={14} className="theme-toggle-icon" aria-hidden="true" />
      )}
      <span className="theme-toggle-label">{label}</span>
    </button>
  );
}
