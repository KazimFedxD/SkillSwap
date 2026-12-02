# 003 — 3-Way Theme Switcher & Archival Midnight Dark Theme

## Overview
Adds a persistent 3-way theme preference (`light` | `dark` | `system`) and a cohesive warm dark palette (`:root[data-theme='dark']`) across every SkillSwap frontend view while preserving the existing warm parchment light theme verbatim.

## Entry Points
1. **Pre-Paint Boot Entry:** `frontend/index.html` inline `<head>` script (runs synchronously before first paint)
2. **React Provider Entry:** `App` (`src/App.tsx`) → `ThemeProvider` (`src/context/ThemeContext.tsx`)
3. **Interactive Switcher Entry:** `ThemeToggle` (`src/components/ThemeToggle.tsx`) rendered in:
   - `LandingPage` (`src/pages/LandingPage.tsx` — `.public-topbar`)
   - `PublicSkillsPage` (`src/pages/SkillsPage.tsx` — `.public-topbar`)
   - `NotFoundPage` (`src/pages/NotFoundPage.tsx` — `.public-topbar`)
   - `AppShell` (`src/components/AppShell.tsx` — `.app-header-top` for `/app`, `/app/skills`, `/app/:section`)
   - `AdminCategoriesPage` (`src/pages/AdminCategoriesPage.tsx` — `.app-header-top`)
   - `AuthLayout` (`src/components/AuthLayout.tsx` — `.auth-main-topbar` for `/login` and `/register`)

## Function Call Order (Entry → Outcome)

### 1. Initial Page Load (No-Flash Boot)
1. Browser parses `frontend/index.html` `<head>`.
2. Inline boot script reads `localStorage.getItem('skillswap.theme')`, validates `'light' | 'dark' | 'system'` (defaulting to `'light'`), evaluates `window.matchMedia('(prefers-color-scheme: dark)').matches` when `'system'`, and assigns `document.documentElement.dataset.theme` and `document.documentElement.style.colorScheme`.
3. `src/index.css` activates either `:root` (light) or `:root[data-theme='dark']` (dark) tokens before the first paint.

### 2. React Hydration & Live Listeners
1. `ThemeProvider` (`src/context/ThemeContext.tsx`) mounts and calls `readStoredThemePreference()` and `getSystemPrefersDark()` (`src/lib/theme-storage.ts`).
2. `resolveTheme(preference, systemPrefersDark)` computes `resolvedTheme` (`'light' | 'dark'`).
3. `useEffect` invokes `applyResolvedTheme(resolvedTheme)` to keep `<html data-theme>` and `colorScheme` synchronized.
4. `ThemeProvider` subscribes to:
   - `window.matchMedia('(prefers-color-scheme: dark)')` `'change'` events → updates `systemPrefersDark`, automatically switching themes when `preference === 'system'`.
   - `window` `'storage'` events for `THEME_STORAGE_KEY` (`skillswap.theme`) → calls `parseThemePreference(event.newValue)` to synchronize across open tabs.

### 3. User Clicks Theme Switcher
1. User clicks `<ThemeToggle />` (`src/components/ThemeToggle.tsx`) → triggers `cycleTheme()` from `useTheme()`.
2. `cycleTheme()` calls `getNextThemePreference(current)` (`light → dark → system → light`), persists via `writeStoredThemePreference(next)`, and updates React state.
3. `ThemeProvider` recomputes `resolvedTheme`, calls `applyResolvedTheme(resolvedTheme)`, and `<ThemeToggle />` updates its icon (`Sun` / `Moon` / `Monitor`), label, and `aria-label`.

## Files Created / Modified in This Cycle (Strictly Inside `frontend/`)
- **Created:** `frontend/src/lib/theme-storage.ts`, `frontend/src/lib/theme-storage.test.ts`, `frontend/src/context/ThemeContext.tsx`, `frontend/src/components/ThemeToggle.tsx`, `frontend/docs/flows/003-theme-switcher-and-dark-mode.md`
- **Modified:** `frontend/index.html`, `frontend/package.json`, `frontend/src/index.css`, `frontend/src/App.tsx`, `frontend/src/components/AppShell.tsx`, `frontend/src/components/AuthLayout.tsx`, `frontend/src/pages/LandingPage.tsx`, `frontend/src/pages/SkillsPage.tsx`, `frontend/src/pages/NotFoundPage.tsx`, `frontend/src/pages/AdminCategoriesPage.tsx`, `frontend/decisions.md`
