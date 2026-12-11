# Decisions Log

## 2026-12-11 16:08 — Clean SaaS Frontend Replacement, Tailwind v3.4 + `#`-Path Vite Runner & Single-Flight Axios Client
**Decision:** Wiped legacy `frontend/` code and scaffolded a new React 19 + TypeScript (strict) + Vite 6 + Tailwind CSS v3.4 + TanStack Query v5 + Axios SaaS architecture wired directly to `http://localhost:5147` (`VITE_API_BASE_URL`), retaining a `#`-safe `os.tmpdir()` entry-level symlink runner (`frontend/run-vite.mjs`) and pinning Vite dev server to port `5173`.
**Why:**
1. The workspace path `/mnt/Win/Projects/C#/SkillSwap` contains `#`, which truncates Vite `file://` module paths when invoked directly; `run-vite.mjs` + `resolve.preserveSymlinks` keeps dev, HMR, and production builds deterministic.
2. Tailwind CSS v3.4 (`fast-glob`) traverses symlinked `src/` inside `tmpdir()` cleanly, avoiding Tailwind v4 Oxide's default symlink skip behavior while delivering full CSS custom property SaaS theming (`#F8FAFC` / `#FFFFFF` / `#4F46E5` light-first + dark mode tokens).
3. A single Axios client (`src/api/client.ts`) with a module-level `refreshPromise` queue and per-request `_retried` flag prevents concurrent `401` responses from invalidating rotated refresh tokens, strips `Content-Type` automatically for `FormData` multipart boundaries, and normalizes both SkillSwap `GenericResponse<T>` errors and ASP.NET Core `ValidationProblemDetails`.
4. Defensive `404 → []` mapping inside `categories.ts` and `skills.ts` prevents empty backend search results from crashing list views.
**Rejected:**
- `@tailwindcss/vite` v4 inside the `tmpdir()` symlink workspace (Oxide skips directory symlinks by default).
- Incremental patching of legacy `frontend/` CSS/Fetch code (full clean-slate SaaS replacement requested).
- Adding a Vite `/api` proxy instead of direct `VITE_API_BASE_URL` (backend `FrontendCors` explicitly authorizes `http://localhost:5173`).
