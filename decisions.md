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

## 2026-12-11 16:12 — TanStack Query-Backed AuthContext & Reactive Dual-Balance HUD
**Decision:** Bound `AuthContext` directly to TanStack Query's `['users', 'me']` query (`GET /api/User/me`), synced with `localStorage` (`skillswap.auth`) subscription events across tabs and Axios token refresh rotation, and wired `AppShell`'s sticky topbar Dual-Balance HUD (`FavourPoints` Amber wallet pill + `ReputationScore` Emerald lifetime pill) directly to `AuthContext.user`.
**Why:**
1. Eliminates state duplication between auth state and server cache: any mutation invalidating `['users', 'me']` (Favour escrow deduction, cancel/reject refund, Exchange/Favour verification payout, skill CRUD, profile update) updates the topbar wallet & reputation HUD instantaneously.
2. Auto-calling `POST /api/Auth/login` right after `POST /api/Auth/register` (with graceful fallback to `/login`) bridges the backend quirk where `/register` returns `UserResponse` without tokens.
**Rejected:**
- Storing a separate `useState<MyProfileResponse>` copy inside `AuthContext` that requires manual `refreshProfile()` calls in every mutation handler (prone to stale wallet balances).

## 2026-12-11 16:18 — PartnerPicker Directory Bridge & Split-Pane Exchange Refutation Polarity
**Decision:** Built a reusable `PartnerPicker` modal component combining `POST /api/Skill` (`Offered`) and `GET /api/User/leaderboard?limit=50` when proposing Exchanges or drafting Favours without a preselected member, and modeled Exchange verification/refutation strictly through pure helpers in `src/utils/permissions.ts`.
**Why:**
1. `UserController` exposes no global user-search endpoint; merging offered skill owners with leaderboard entries lets members initiate trades from `/exchanges` or `/favours` without dead ends while hydrating full partner skills via `GET /api/User/{id}`.
2. Backend partial refutation stores `offerorRefuteReason` on the Offeror side (set by Offeree) and `offereeRefuteReason` on the Offeree side (set by Offeror), while `offerorsOk` reflects Offeror verifying Offeree; centralizing this in `permissions.ts` keeps split-pane UI banners and button gating 100% consistent with `ExchangeService`.
**Rejected:**
- Asking users to type raw numeric User IDs manually in Propose Exchange / Draft Favour modals.

## 2026-12-11 16:21 — Draft-First Favour Auto-Save Before Escrow Submission
**Decision:** In `FavourDetailPage`, clicking **Submit & Escrow** while local draft inputs (`title`, `description`, `extraBonusPoints`) differ from the saved server draft automatically dispatches `PUT /api/Favour/{id}/draft` first and then `POST /api/Favour/{id}/submit`, while strictly clamping `extraBonusPoints` to `Math.min(baseAiPoints * 2, 100)` and disabling submission when `previewTotalCost > user.favourPoints`.
**Why:**
1. Prevents requesters from adjusting the `ExtraBonusPoints` slider, clicking **Submit & Escrow** directly, and accidentally escrowing the older unsaved `totalFavourPoints` value.
2. Live wallet balance comparison against `AuthContext.user.favourPoints` (backed by `['users', 'me']`) catches insufficient-wallet cases cleanly before round-tripping a `400` error.
**Rejected:**
- Forcing users to disable Submit until they separately click Save Draft (adds unnecessary friction during Step 2).
