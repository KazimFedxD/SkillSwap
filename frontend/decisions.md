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

## 2026-12-02 22:18 — Skill Marketplace CRUD, Dual Public/Workspace Views & 404-Masked Standalone Admin Categories
**Decision:** Wired `SkillController` and `CategoryController` into `frontend/src/lib/api.ts` (`skillsApi`, `categoriesApi`), exposed a shared `SkillsMarketplace` view at both public `/skills` (read-only browse + `users-by-skill` Find Members tab) and authenticated `/app/skills` (full Create/Edit/Delete + My Skills), and added a standalone `/admin/categories` console guarded by `AdminRoute` that renders the exact same `NotFoundPage` (`404`) to non-admins and unauthenticated visitors.
**Why:**
1. Returning the identical `404` page for non-admins/guests on `/admin/categories` avoids disclosing that an admin console exists while hiding admin links from `AppShell` and `DashboardPage` for regular users.
2. `SkillController.GetSkills` and `CategoryController.GetCategories` return HTTP `404` when empty; treating `404` as `[]` on list/search endpoints gives clean empty states without error banners.
3. Browsers disallow request bodies on `GET`; `skillsApi.list()` routes simple queries through `GET /api/skill?query=...` and advanced filter bodies through `POST` (`VITE_SKILL_FILTER_PATH`, default `/api/skill/search` to avoid colliding with `POST /api/skill` `CreateSkill`), falling back to `GET /api/skill` + client-side `filterAndDedupeSkills()` if the filter route is unmapped.
4. `CategoryService.DeleteCategory` cascades and removes every skill in the deleted category; adding an explicit two-step inline confirmation warning prevents accidental data loss.
**Rejected:**
- Sending a JSON body on `GET /api/skill` (impossible in browsers per WHATWG Fetch Standard).
- Showing a `403 Forbidden` screen on `/admin/categories` (explicitly requested to show `404 Not Found` instead).
- Duplicating the Marketplace UI between `/skills` and `/app/skills` (one shared component parameterized by `publicMode` keeps maintenance minimal).
