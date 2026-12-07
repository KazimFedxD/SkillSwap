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
3. Browsers disallow request bodies on `GET`; `skillsApi.list()` routes simple queries through `GET /api/skill?query=...` and filtered queries through `POST /api/skill?query=...` (matching `SkillController.GetSkillsFiltered`), while `skillsApi.create()` posts to `POST /api/skill/create`.
4. `CategoryService.DeleteCategory` cascades and removes every skill in the deleted category; adding an explicit two-step inline confirmation warning prevents accidental data loss.
**Rejected:**
- Sending a JSON body on `GET /api/skill` (impossible in browsers per WHATWG Fetch Standard).
- Showing a `403 Forbidden` screen on `/admin/categories` (explicitly requested to show `404 Not Found` instead).
- Duplicating the Marketplace UI between `/skills` and `/app/skills` (one shared component parameterized by `publicMode` keeps maintenance minimal).

## 2026-12-02 22:43 — 3-Way Theme Switcher (Light / Dark / System) & Archival Midnight Dark Palette
**Decision:** Added a 3-way theme system (`light` | `dark` | `system`, defaulting to `light` for brand-new visitors) backed by `src/lib/theme-storage.ts`, `src/context/ThemeContext.tsx`, an inline anti-FOUC `<head>` boot script in `index.html`, a reusable compact icon+label pill switcher (`src/components/ThemeToggle.tsx`) mounted across all layouts, and a warm "Archival Midnight Ledger" dark theme under `:root[data-theme='dark']` in `src/index.css`.
**Why:**
1. Preserving `:root` values verbatim and extracting previously hardcoded light colors (`.public-topbar`, `.ticket-header`, `.auth-aside`, `.input:focus`, `.modal-backdrop`, borders/shadows) into semantic tokens keeps the existing light theme 100% unchanged while ensuring WCAG AA+ contrast in dark mode.
2. Keeping `.ticket-header` and `.auth-aside` as dedicated dark editorial ink bands (`--ticket-header-bg`, `--aside-bg`) prevents inverted mint/parchment accents from becoming illegible in dark mode.
3. Applying `data-theme` and `colorScheme` synchronously inside `index.html` prevents a bright parchment flash when reloading with `dark` or dark-OS `system` active, while `ThemeContext` keeps live `prefers-color-scheme` and cross-tab `storage` updates synchronized.
**Rejected:**
- Adding a third-party theme library (`next-themes` / CSS-in-JS) when native CSS custom properties + ~80 lines of React Context cover storage, media-query listening, and cross-tab sync with zero dependencies.
- Inverting `--shadow-ledger` / `--ink` blindly in dark mode (creates harsh bright-cream drop shadows and unreadable inverted panels).
- Defaulting brand-new visitors to `system` without explicit preference (keeping `light` as the initial default preserves the approved light look until the user switches).

## 2026-12-07 10:28 — Skill Exchanges Workspace, Multi-Item Barter Tickets & Counter-Offer Side Swapping
**Decision:** Wired `ExchangeController` (`/api/exchange`) into `frontend/src/lib/api.ts` (`exchangesApi`), added pure normalization/permission/draft utilities (`src/lib/exchanges-utils.ts` + `exchanges-utils.test.ts`), built a unified multi-item Create & Counter modal (`src/components/ExchangeFormModal.tsx`), a Specimen Ticket detail inspector (`src/components/ExchangeDetailModal.tsx`), and the `/app/exchanges` workspace (`src/pages/ExchangesPage.tsx`), plus a **Propose Swap** deep-link CTA on Marketplace skill cards (`src/pages/SkillsPage.tsx`).
**Why:**
1. `Exchange.CounterExchange` flips `Offeror` and `Offeree` when creating a counter-exchange; `buildCounterDraftFromExchange()` swaps `requestedItems` ↔ `offeredItems` and `offereeDescription` ↔ `offerorDescription` when opening the Counter modal so the countering member edits "You Offer" and "You Request" naturally.
2. Keeping `SkillResponse.User` as email (`string`) while adding `UserId` (`int`) and `Username` (`string`) preserves existing Skill Marketplace ownership checks and filters while allowing `ExchangeFormModal` to resolve `OffereeId` directly from any Marketplace skill card.
3. `CompleteExchange` currently throws `NotImplementedException` on the backend; keeping `canComplete = false` in `getAvailableExchangeActions()` avoids exposing a `500` error trigger while displaying clear active-agreement status on `Accepted` swaps.
**Rejected:**
- Exposing an active Complete button before `ExchangeService.CompleteExchange` is implemented on the backend.
- Hardcoding light-only colors on new Exchange cards/modals; reused existing Specimen Ticket and Barter Ledger semantic CSS tokens for seamless Light/Dark parity.
