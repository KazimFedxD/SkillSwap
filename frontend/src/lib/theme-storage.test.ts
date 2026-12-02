import {
  DEFAULT_THEME_PREFERENCE,
  getNextThemePreference,
  parseThemePreference,
  resolveTheme,
} from './theme-storage.ts';

function expectEqual<T>(actual: T, expected: T, label: string): void {
  if (actual !== expected) {
    throw new Error(`${label}: expected ${String(expected)}, got ${String(actual)}`);
  }
}

// parseThemePreference validation & fallback
expectEqual(parseThemePreference('light'), 'light', 'parse light');
expectEqual(parseThemePreference('dark'), 'dark', 'parse dark');
expectEqual(parseThemePreference('system'), 'system', 'parse system');
expectEqual(parseThemePreference(null), DEFAULT_THEME_PREFERENCE, 'parse null');
expectEqual(parseThemePreference(undefined), DEFAULT_THEME_PREFERENCE, 'parse undefined');
expectEqual(parseThemePreference('midnight'), DEFAULT_THEME_PREFERENCE, 'parse invalid');

// resolveTheme matrix (3 preferences x 2 OS modes)
expectEqual(resolveTheme('light', false), 'light', 'light + OS light');
expectEqual(resolveTheme('light', true), 'light', 'light + OS dark');
expectEqual(resolveTheme('dark', false), 'dark', 'dark + OS light');
expectEqual(resolveTheme('dark', true), 'dark', 'dark + OS dark');
expectEqual(resolveTheme('system', false), 'light', 'system + OS light');
expectEqual(resolveTheme('system', true), 'dark', 'system + OS dark');

// getNextThemePreference 3-way cycle
expectEqual(getNextThemePreference('light'), 'dark', 'cycle light -> dark');
expectEqual(getNextThemePreference('dark'), 'system', 'cycle dark -> system');
expectEqual(getNextThemePreference('system'), 'light', 'cycle system -> light');

console.log('PASS: theme-storage preference parsing, resolution, and cycling checks');
