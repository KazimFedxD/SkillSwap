# 001 — Frontend Authentication & Protected Workspace Shell

## Overview
Implements the React + TypeScript + Vite frontend inside `frontend/` wired end-to-end to `SkillSwap.Controllers.AuthController` (`/api/auth/register`, `/api/auth/login`, `/api/auth/refresh`, `/api/auth/authorized`, `/api/auth/admin`), along with the public landing page, split-screen login/registration flows, and authenticated workspace shell ready for upcoming Skill Marketplace integration.

## Entry Points
1. **Dev / Build CLI Entry:** `frontend/run-vite.mjs` (invoked via `npm run dev` / `npm run build`)
2. **Browser Runtime Entry:** `frontend/index.html` → `frontend/src/main.tsx` → `frontend/src/App.tsx`

## Function Call Order (Entry → Outcome)

### 1. Boot & Session Hydration
1. `main.tsx` mounts `<App />` (`src/App.tsx`).
2. `App` wraps `<BrowserRouter>` inside `<AuthProvider>` (`src/context/AuthContext.tsx`).
3. `AuthProvider` runs its `bootstrap()` effect on mount:
   - Calls `loadSession()` (`src/lib/auth-storage.ts`) to read `skillswap.session.v1` from `localStorage`.
   - Calls `decodeJwtUser(session.accessToken, session.email)` (`src/lib/auth-storage.ts`) to Base64URL-decode ASP.NET Core claim URIs (`nameidentifier`, `name`, `emailaddress`, Microsoft `role`, `exp`).
   - Calls `isTokenExpired(decoded.exp)`: if expired, calls `refreshStoredSession()` (`src/lib/api.ts`) → `POST /api/auth/refresh` → `saveSession()`.
   - Sets `status = 'authenticated'` and verifies live backend state via `authApi.checkAuthorized()` → `apiRequest('/api/auth/authorized')`.
4. `<ProtectedRoute>` and `<GuestOnlyRoute>` (`src/components/RouteGuards.tsx`) read `useAuth().status` to gate `/app/*` vs. `/login` and `/register`.

### 2. Registration Flow (`/register`)
1. `RegisterPage.handleSubmit` (`src/pages/RegisterPage.tsx`) validates username (`2..50` chars), email format, password length, and confirmation match.
2. Calls `useAuth().register({ username, email, password })` (`src/context/AuthContext.tsx`).
3. `AuthProvider.register` calls `authApi.register()` (`src/lib/api.ts`) → `apiRequest('/api/auth/register')` → Vite proxy → `AuthController.Register`.
4. On `200 OK`, `AuthProvider.register` immediately chains `login({ email, password })`:
   - Calls `authApi.login()` → `POST /api/auth/login` → receives `{ email, accessToken, refreshToken }`.
   - Calls `saveSession()` (`src/lib/auth-storage.ts`), notifying `subscribeSession` listeners to populate `user` and set `status = 'authenticated'`.
   - Calls `authApi.checkAuthorized()` to record the server handshake confirmation.
5. `RegisterPage` navigates to `/app` (`DashboardPage`), or falls back to `/login` with `state.registeredEmail` pre-populated if auto-login fails.

### 3. Login, Automatic 401 Refresh & Logout
1. `LoginPage.handleSubmit` (`src/pages/LoginPage.tsx`) calls `useAuth().login()` → `authApi.login()` → `saveSession()` → navigates to `location.state.from || '/app'`.
2. On any authenticated call in `apiRequest<T>()` (`src/lib/api.ts`):
   - Attaches `Authorization: Bearer <accessToken>`.
   - If the backend responds `401 Unauthorized` (and `skipAuthRefresh` is false), `apiRequest` awaits single-flight `refreshStoredSession()` (`POST /api/auth/refresh`), persists rotated tokens via `saveSession()`, and retries `execute(refreshed.accessToken)` once.
   - If refresh fails, `clearSession()` wipes `localStorage` and resets `AuthProvider` to `'unauthenticated'`.
3. Clicking **Sign out** in `AppShell.handleLogout` (`src/components/AppShell.tsx`) calls `useAuth().logout()` → `clearSession()` → redirects to `/login`.

## Files Created in This Cycle (Strictly Inside `frontend/`)
- `frontend/package.json`, `frontend/tsconfig.json`, `frontend/vite.config.ts`, `frontend/run-vite.mjs`, `frontend/index.html`, `frontend/.gitignore`
- `frontend/src/vite-env.d.ts`, `frontend/src/main.tsx`, `frontend/src/App.tsx`, `frontend/src/index.css`
- `frontend/src/lib/types.ts`, `frontend/src/lib/auth-storage.ts`, `frontend/src/lib/auth-storage.test.ts`, `frontend/src/lib/api.ts`
- `frontend/src/context/AuthContext.tsx`
- `frontend/src/components/RouteGuards.tsx`, `frontend/src/components/AuthLayout.tsx`, `frontend/src/components/AppShell.tsx`
- `frontend/src/pages/LandingPage.tsx`, `frontend/src/pages/LoginPage.tsx`, `frontend/src/pages/RegisterPage.tsx`, `frontend/src/pages/DashboardPage.tsx`
