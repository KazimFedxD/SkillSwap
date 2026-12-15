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

## 2026-12-11 18:05 — Restore "Barter Ledger" Theme via Tailwind Palette Remap
**Decision:** Kept the SaaS layout and brought back the original ledger look (paper `#f6f2ea`, ink `#161513`, terracotta `#d94e28`, forest, ochre, Fraunces headings, 1.5px ink borders, hard `Npx Npx 0` offset shadows, paper grain). The main mechanism is **overriding Tailwind's default palette scales** in `tailwind.config.js` (`indigo/orange→terracotta`, `emerald/green→forest`, `amber/yellow→ochre`, `rose/red→brick`, `slate/gray→warm stone`, `purple/violet→plum`, `blue/sky→ink-blue`), plus remapped `boxShadow`/`borderRadius` scales and CSS-var tokens. Primitives (`Button`, `Card`, `Modal`, `Badge`, `Input`/`Select`/`Textarea`) got styling-only tweaks. `canvas`/`surface`/`subtle`/`line-strong` are now defined as `rgb(var(--x-rgb) / <alpha-value>)` so opacity modifiers like `bg-surface/90` actually generate.
**Why:** The new UI hardcodes ~800 palette classes across 34 files. Remapping the scales re-themes all of them in one place, with no layout risk and no churn in page files. Static hex scales keep `dark:` variants and `/15`-style alpha modifiers working.
**Rejected:**
- Restoring the old 2,000-line hand-written CSS: it targets the old class names and old layout.
- Find/replace of every palette class in page files: huge diff, easy to miss spots, and later changes would drift back to indigo.
- Semantic token rename (`bg-accent` etc.) across all pages: right long-term, but well beyond "only change the theme".


## 2026-12-12 21:50 — End-to-End Async Email Notification Wiring & Resilient SMTP Handling
**Decision:** Injected `IEmailService` into `AuthService`, `ExchangeService`, and `FavourService` to dispatch all 28 RazorLight email templates after `db.SaveChanges()`. Propagated `async`/`await` (with `CancellationToken`) cleanly from each email-sending service method through its interface up to `AuthController`, `ExchangeController`, and `FavourController` (zero `Task.Run`). Awaited multi-recipient emails sequentially, guarded `EmailService.SendEmailAsync` with `ILogger<EmailService>` so unconfigured/failing SMTP logs instead of aborting persisted mutations, sent `ExchangeVerifiedPartner` only on the first verification (sending `ExchangeCompleted` to both sides on the second verification), suppressed `FavourCanceledProvider` when canceling a private `Draft`, and changed `backend.csproj` from `<None Update>` to `<Content Update>` so `.cshtml` templates copy to `AppContext.BaseDirectory/Email/Templates/`.
**Why:**
1. True end-to-end `async`/`await` avoids thread-pool starvation, unhandled background exceptions, and disposed-scope races caused by `Task.Run` fire-and-forget.
2. Sequential `await` avoids Gmail SMTP concurrent-connection throttling and prevents first-compile RazorLight races when two recipients share the same template key.
3. Persisting state via `db.SaveChanges()` before sending mail means an unhandled SMTP exception would leave the database mutated while returning HTTP `500`; logging inside `EmailService` keeps API responses consistent and allows local development without SMTP credentials.
4. Sending only `ExchangeCompleted` on the second verification avoids duplicate emails to the first verifier from a single click, and suppressing `FavourCanceledProvider` for canceled drafts prevents notifying providers about private drafts they never saw.
5. Under `Microsoft.NET.Sdk.Web`, `.cshtml` files default to `Content` items, so `<None Update>` previously matched zero files and left `bin/.../Email/Templates/` missing at runtime.
**Rejected:**
- `Task.Run(() => email.SendEmailAsync(...))` fire-and-forget (explicitly forbidden; risks unobserved exceptions and disposed DI scopes).
- `Task.WhenAll` across dual-recipient emails (risks SMTP rate-limiting on Gmail and concurrent first-compile cache misses on identical RazorLight keys).
- Letting SMTP exceptions bubble up as HTTP `500` after `db.SaveChanges()` already persisted the mutation.
- Sending both `ExchangeVerifiedPartner` (`WaitingOnYourVerification = false`) and `ExchangeCompleted` on the final verification click.

## 2026-12-15 16:35 — Dark Cyber-Modern Email Template System & RazorLight Demo Regeneration
**Decision:** Redesigned all 28 self-contained RazorLight email templates in `backend/Email/Templates/*.cshtml` and the local preview gallery (`email-demos/index.html` + 28 rendered `.html` files) from the legacy warm Barter Ledger theme (`#F6F2EA` / `#161513` / `#D94E28` / `Fraunces` / brutalist offset shadows) to the redesigned frontend's dark-first **Vibrant Cyber-Modern** theme (`#040712` cyber-grid canvas, `#0A1020` rounded-2xl cards, `#111B33` inset surfaces, `#F8FAFC`/`#CBD5E1`/`#94A3B8` typography in `Plus Jakarta Sans` + `JetBrains Mono`, gradient-bordered `SkillSwap` emblem, `rounded-full` status pills matching `StatusBadge.tsx`, gradient `Button.tsx` CTAs, and Amber/Emerald `DualBalanceHud` metric cards). Kept every `.cshtml` template self-contained with inline table CSS, solid-hex fallbacks alongside CSS linear gradients, and `<meta name="color-scheme" content="dark">`, and rendered all 28 `email-demos/*.html` files directly through `EmailService.RenderTemplate` + `RazorLightEngine`.
**Why:**
1. The frontend redesign (`1f7116e`) defaulted SkillSwap to a dark obsidian Cyber-Modern visual language, leaving transactional emails visually disconnected on the old warm-paper theme.
2. Keeping all 28 `.cshtml` files self-contained preserves zero-change compatibility with `EmailService.RenderTemplate` (`CompileRenderStringAsync`), `backend.csproj` `<Content Update>`, and all 28 `EmailModels` without introducing RazorLight layout resolution risk.
3. Email clients (notably Gmail) strip inline `<svg>` elements; using a styled gradient-framed HTML table emblem (`&#8644;`) inside `.cshtml` emails while using the animated SVG `SkillSwapLogo` inside the browser-only `email-demos/index.html` gallery guarantees reliable rendering across inbox clients and rich fidelity in the browser preview.
4. Generating `email-demos/*.html` via the real `EmailService.RenderTemplate` pipeline validates that all 28 Razor templates compile cleanly under RazorLight and guarantees the demos match production HTML byte-for-byte.
**Rejected:**
- Light-only Cyber-Modern emails (`#F8FAFC` / `#FFFFFF`): diverges from the frontend's default dark theme (`ThemeContext` defaults to `'dark'`).
- Introducing a shared RazorLight `_EmailLayout.cshtml`: unnecessary indirection that risks `CompileRenderStringAsync` template-key resolution edge cases when `EmailService` already compiles templates individually.
- Embedding raw inline `<svg>` for the logo inside `.cshtml` templates: stripped by Gmail and inconsistently supported in Outlook desktop.


## 2026-12-15 16:59 — Restrict Proof Submissions to Images Only (JPG, PNG, WebP)
**Decision:** Restricted Exchange and Favour proof submissions across both frontend (`validation.ts`, `ProofSubmissionModal.tsx`) and backend (`ProofValidator.cs`) to require 1–5 image files (`image/jpeg`, `image/png`, `image/webp`, `<= 10 MB`), removing `application/pdf` support, hiding external proof URL inputs in the UI, rejecting non-empty `Links` on the backend, and adding magic-byte header verification (`MatchesImageSignature`) alongside MIME type checks. Preserved `Links`/`ProofLinks` fields on DTOs, models, email templates, and portfolio cards so historical records remain intact and future link/PDF support can be re-enabled without schema changes.
**Why:**
1. Current time constraints limit proof evaluation to direct image inputs rather than PDF parsing or external link scraping.
2. Enforcing image-only validation on both the client (immediate UX feedback + clear "Images only for now" notice) and server (MIME + magic-byte signature verification) ensures malformed, spoofed, or link-only payloads cannot bypass the UI.
3. Keeping `ProofLinks` on persisted models and `ValidateAndNormalize`'s return signature (`[]` for new submissions) avoids breaking existing completed Exchanges/Favours, portfolio rendering, or email templates.
**Rejected:**
- Deleting `ProofLinks` / `OfferorProofLinks` / `OffereeProofLinks` from DTOs, models, and `PortfolioCard`: unnecessary breaking churn for a temporary scope constraint and would break historical portfolio items.
- Relying solely on HTML `accept` attributes or `IFormFile.ContentType`: easily bypassed via drag-and-drop or spoofed HTTP headers without magic-byte verification.


## 2026-12-15 17:30 — Anthropic SDK AiService with Model-Name Prompt Dispatch & Thinking-Safe JSON Parsing
**Decision:** Replaced the stub `AiService` with a complete `Anthropic` (`v13.21.0`) implementation under `backend/AI/`, mirroring `backend/Email/`'s model-driven design: moved `backend/DTOs/AiDTO.cs` into `backend/AI/DTOs/Response.cs`, added typed `AiRequest` models in `backend/AI/DTOs/Request.cs`, isolated all system prompts in `backend/AI/AiPrompts.cs` keyed strictly by `request.GetType().Name`, and returned an intermediate `AiApiResponse` DTO exposing `Thinking`, `RawText`, `JsonContent`, and `ParseContent<T>()`. Left `Thinking` unset on `MessageCreateParams` (relying on model default thinking) while stripping both SDK `ThinkingBlock`/`RedactedThinkingBlock` variants and inline `<think>...</think>` tags plus markdown fences before balanced JSON object extraction. Configured one automatic JSON-parse retry, fail-closed error handling for `EvaluateProofAsync`, safe fallback defaults (`10` pts/item, `5` bonus pts) for Exchange/Favour valuations, `NormalizeBaseUrl` trailing-`/v1` cleanup, `timeout = 60000` ms / `maxTokens = 4096` defaults, and `Singleton` DI registration for `IAiService`.
**Why:**
1. Separating prompts (`AiPrompts.cs`), request DTOs (`Request.cs`), and response DTOs (`Response.cs`) keeps prompt iteration clean and ensures adding a new AI workflow only requires a new `AiRequest` subclass + matching prompt entry.
2. Dual thinking separation (`TryPickThinking` + `<think>` stripping + string-aware balanced `{...}` scanning) works reliably across both native Claude thinking blocks and Anthropic-compatible providers (e.g., MiniMax M4) without letting reasoning prose corrupt JSON deserialization.
3. Failing closed on proof evaluation prevents broken/unconfigured AI endpoints from silently auto-approving unverified deliverables, while falling back on Exchange/Favour valuations keeps proposal/draft creation resilient.
4. Registering `IAiService` as a singleton with lazy `AnthropicClient` initialization avoids per-request `HttpClient` socket exhaustion while keeping startup safe when `AISettings:apiKey` is unset.
**Rejected:**
- Sending explicit `ThinkingConfigEnabled` on every request: unnecessary and potentially rejected on Anthropic-compatible models (such as MiniMax M4) that enable thinking by default.
- Failing closed on Exchange/Favour valuations or falling back to a passing score on proof evaluation: valuations can safely use neutral defaults during outages, whereas proof approval must never bypass AI inspection.
- Registering `AiService` as `Scoped` while instantiating a fresh `AnthropicClient` per request: risks socket exhaustion under load.