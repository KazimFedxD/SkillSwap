# 002 — Skill Marketplace CRUD & Standalone Admin Category Console

## Overview
Wires the React + TypeScript frontend (`frontend/`) to `SkillController` (`/api/skill`) and `CategoryController` (`/api/category`), adding:
- Public read-only Skill Marketplace at `/skills` and full authenticated CRUD workspace at `/app/skills` (with a **Find Members** tab backed by `POST /api/skill/users-by-skill`).
- Standalone Admin Category Management console at `/admin/categories` protected by `AdminRoute`, which renders the shared `404 Not Found` page (`NotFoundPage`) to guests and non-admin users.

## Entry Points
1. **Public Marketplace Entry:** `/skills` → `App.tsx` → `PublicSkillsPage` (`src/pages/SkillsPage.tsx`)
2. **Workspace Marketplace Entry:** `/app/skills` → `ProtectedRoute` → `AppShell` → `WorkspaceSkillsPage` (`src/pages/SkillsPage.tsx`)
3. **Admin Category Entry:** `/admin/categories` → `AdminRoute` (`src/components/RouteGuards.tsx`) → `AdminCategoriesPage` (`src/pages/AdminCategoriesPage.tsx`) or `NotFoundPage` (`src/pages/NotFoundPage.tsx`)

## Function Call Order (Entry → Outcome)

### 1. Browsing, Filtering & Inspecting Skills (`/skills` and `/app/skills`)
1. `SkillsMarketplace` (`src/pages/SkillsPage.tsx`) mounts and invokes `loadCategories()` and `loadSkills()`.
2. `loadCategories()` calls `categoriesApi.list()` (`src/lib/api.ts`) → `apiRequest('/api/category')` → Vite `/api` proxy → `CategoryController.GetCategories`. Empty `404` responses map cleanly to `[]`.
3. `loadSkills()` builds `SkillFilterParams` from the active tab (`all` | `offered` | `wanted` | `mine`), search query, category chip, and min/max proficiency selects:
   - `offered` / `wanted` call `skillsApi.list(filters)`:
     - Simple queries call `fetchSkillsGet(query)` → `GET /api/skill?query=...`.
     - Filtered queries call `POST` to `SKILL_FILTER_PATH` (default `/api/skill/search`, configurable via `VITE_SKILL_FILTER_PATH`) with `buildSkillFilterBody(filters)`. If unmapped (`405` or empty `404`), falls back to `GET /api/skill` + client-side `filterAndDedupeSkills()`.
   - `all` / `mine` call `skillsApi.listAll(filters)` → parallel Offered + Wanted fetches merged and deduplicated by `id`.
4. Clicking **Inspect** on any card calls `handleInspect(skill)` → `skillsApi.getById(skill.id)` → `GET /api/skill/{id}` → opens `SkillDetailModal`.

### 2. Creating, Editing & Deleting Skills (`/app/skills` — Authenticated)
1. **Create:** Clicking **Publish Skill** opens `SkillFormModal` (`src/components/SkillFormModal.tsx`) with `initialSkill = null`.
   - `SkillFormModal.handleSubmit` runs `validateSkillPayload()` (`src/lib/skills-utils.ts`, mirroring `Skill.Validate()`), then calls `skillsApi.create(payload)` → `POST /api/skill` (with Bearer JWT + automatic 401 refresh via `apiRequest`).
   - `onSaved()` shows a confirmation banner and triggers `loadSkills()`.
2. **Edit:** Shown only when `isSkillOwner(skill, user?.email)` is true. Opens `SkillFormModal` pre-filled → `skillsApi.update(id, payload)` → `PUT /api/skill/{id}`.
3. **Delete:** Clicking **Delete** toggles an inline confirmation strip (`confirmDeleteId`). Confirming calls `handleDelete(id, name)` → `skillsApi.remove(id)` → `DELETE /api/skill/{id}` and removes the card from state.

### 3. Finding Members by Skill Stack (`Find Members` Tab)
1. `handleFindMembers` parses comma/newline skill tags via `parseSkillTagInput()` (`src/lib/skills-utils.ts`).
2. Calls `skillsApi.findUsersBySkill(tags, matchMode, listingType)` → `POST /api/skill/users-by-skill?skillNames=...&matchMode=...&listingType=...`.
3. Renders matching `UserNameItem` cards (or a clean empty state on `404`).

### 4. Standalone Admin Category Console (`/admin/categories`)
1. `AdminRoute` (`src/components/RouteGuards.tsx`) reads `useAuth()`:
   - `status === 'loading'` → renders `SessionBootScreen`.
   - `status !== 'authenticated' || user?.role !== 'Admin'` → renders `NotFoundPage` (same 404 page as wildcard `*`).
   - `user?.role === 'Admin'` → renders `<Outlet />` → `AdminCategoriesPage`.
2. `AdminCategoriesPage.loadData()` fetches `categoriesApi.list(query)` and `skillsApi.listAll()` (for live per-category skill counts).
3. **Create / Edit:** `CategoryFormModal.handleSubmit` runs `validateCategoryPayload()` (mirroring `Category.Validate()`), then calls `categoriesApi.create()` (`POST /api/category`) or `categoriesApi.update()` (`PUT /api/category/{id}`).
4. **Delete:** Clicking **Delete** reveals a cascade-deletion warning banner; confirming calls `categoriesApi.remove(id)` (`DELETE /api/category/{id}`) and reloads the category ledger.

## Files Created / Modified in This Cycle (Strictly Inside `frontend/`)
- **Modified:** `frontend/src/lib/types.ts`, `frontend/src/lib/api.ts`, `frontend/src/components/RouteGuards.tsx`, `frontend/src/components/AppShell.tsx`, `frontend/src/App.tsx`, `frontend/src/pages/LandingPage.tsx`, `frontend/src/pages/DashboardPage.tsx`, `frontend/src/index.css`, `frontend/package.json`, `frontend/decisions.md`
- **Created:** `frontend/src/lib/skills-utils.ts`, `frontend/src/lib/skills-utils.test.ts`, `frontend/src/components/SkillFormModal.tsx`, `frontend/src/pages/SkillsPage.tsx`, `frontend/src/pages/AdminCategoriesPage.tsx`, `frontend/src/pages/NotFoundPage.tsx`, `frontend/docs/flows/002-skills-and-admin-categories.md`
