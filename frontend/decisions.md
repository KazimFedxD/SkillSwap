# Frontend Decisions Log

## 2026-11-28 22:02 — React + TypeScript Auth Architecture, Editorial Craft Theme & Vite `#` Path Bridge
**Decision:** Implemented the SkillSwap frontend strictly inside `frontend/` using React 19, TypeScript, `react-router-dom`, a native `fetch` wrapper (`src/lib/api.ts`) with single-flight refresh-token rotation, native Base64URL JWT claim decoding (`src/lib/auth-storage.ts`), Vite `/api` dev proxying (`vite.config.ts`), and an automatic `tmpdir()` symlink wrapper (`run-vite.mjs`). Scoped `decisions.md` and `docs/flows/` inside `frontend/` per explicit user instruction (`strict frontend/`).
**Why:**
1. `backend/Program.cs` does not yet register CORS middleware; proxying `/api` to `http://localhost:5147` keeps requests same-origin on `:5173` with zero backend edits.
2. `AuthService.GenerateAndSaveRefreshToken` overwrites `user.RefreshToken` on every refresh; deduplicating concurrent `401` retries behind one shared `refreshInFlight` promise prevents race conditions.
3. The parent workspace path contains `C#` (`#` character), which causes Vite's internal URL fragment stripper to truncate module paths; `run-vite.mjs` builds a `#`-free real directory in `os.tmpdir()` with entry-level symlinks and `--preserve-symlinks`, keeping HMR and `frontend/dist/` output seamless.
**Rejected:**
- Modifying `backend/Program.cs` to add CORS (forbidden by strict `frontend/`-only constraint).
- Adding Axios, Zustand/Redux, `jwt-decode`, or `react-hook-form` + `zod` (native Web APIs and React Context cover the full auth surface in ~250 lines).
- Generic SaaS UI kits; adopted a custom warm archival parchment + espresso ink "Editorial Craft Guild / Barter Ledger" design system tailored to peer-to-peer skill bartering.
