# 004 — Skill Exchanges Integration & Multi-Item Counter-Offer Barter Ledger

## Overview
Connects `ExchangeController` (`/api/exchange`) to the React + TypeScript frontend (`frontend/`) and applies minimal surgical fixes in `backend/` (leaving `CompleteExchange` as `NotImplementedException` per scope):
- Workspace **Skill Exchanges** ledger at `/app/exchanges` with metrics, status/role tabs, search + status filter chips, and Specimen Ticket cards.
- **Propose Swap** entry points on non-owned skill cards and detail modals in `/app/skills` (and sign-in prompt on public `/skills`).
- Unified multi-deliverable **Create Exchange** (`POST /api/exchange/create`) and **Counter-Offer** (`POST /api/exchange/{id}/counter`) modal with automatic role/side reversal.
- Live-synced **Exchange Detail Modal** (`GET /api/exchange/{id}`) with parent/child counter-offer lineage links and role-gated **Accept**, **Counter**, **Reject**, and **Cancel** actions.

## Entry Points
1. **Workspace Exchanges Entry:** `/app/exchanges` → `ProtectedRoute` → `AppShell` → `ExchangesPage` (`src/pages/ExchangesPage.tsx`)
2. **Marketplace Swap Entry:** `/app/skills` (`SkillsPage.tsx`) → **Propose Swap** button → `navigate('/app/exchanges', { state: { prefillSkill } })` → auto-opens `ExchangeFormModal` (`src/components/ExchangeFormModal.tsx`)

## Function Call Order (Entry → Outcome)

### 1. Loading & Filtering Member Exchanges (`/app/exchanges`)
1. `ExchangesPage` mounts and invokes `loadData()`.
2. `loadData()` runs `exchangesApi.list()` (`GET /api/exchange`) and `skillsApi.listAll()` in parallel.
3. Each raw exchange is normalized by `normalizeExchange()` (`src/lib/exchanges-utils.ts`), handling numeric/string `Status` codes (`0..5`), fallback titles/usernames, and `DateTime.MinValue` guards.
4. `getExchangeViewerRole(exchange, user)` and `getAvailableExchangeActions(exchange, user)` compute role-specific tabs (*Incoming Offers*, *Sent Proposals*, *Accepted*, *History*) and inline button permissions.

### 2. Creating a Swap Proposal (`POST /api/exchange/create`)
1. Triggered either via **New Exchange** on `/app/exchanges` or **Propose Swap** on a `SkillPage` card (`location.state.prefillSkill`).
2. `ExchangeFormModal` groups non-owned skills into `ExchangePartnerOption` entries via `extractPartnersFromSkills()` and pre-populates 1+ `OfferedItems` and 1+ `RequestedItems` rows.
3. Submitting runs `validateExchangeForm()`, formats dates via `dateInputToIsoUtc()`, and posts to `exchangesApi.create()` → `POST /api/exchange/create`.

### 3. Negotiating Counter-Offers (`POST /api/exchange/{id}/counter`)
1. Available when `exchangeStatus === 0` (`Offered`) and viewer is `offeree`.
2. Opening `ExchangeFormModal` in `'counter'` mode runs `buildCounterDraftFromExchange()`, swapping `original.requestedItems` → counter `offeredItems` and `original.offeredItems` → counter `requestedItems` because `Exchange.CounterExchange` makes the original offeree the new offeror.
3. Submitting calls `exchangesApi.counter(exchange.id, payload)` → marks original exchange `Countered` (`1`) and creates a linked child exchange (`counter = true`, `counterNumber + 1`, `parentExchangeId = original.id`).

### 4. Accepting, Rejecting & Canceling (`POST /api/exchange/{id}/accept|reject|cancel`)
1. **Offeree** on `Offered` (`0`): **Accept** calls `exchangesApi.accept(id)`; **Reject** opens a 2-step `.confirm-strip` and calls `exchangesApi.reject(id)`.
2. **Offeror** on `Offered` (`0`): **Cancel** opens a 2-step `.confirm-strip` and calls `exchangesApi.cancel(id)`.
3. **Complete**: Intentionally kept disabled (`canComplete = false`) until `ExchangeService.CompleteExchange` is implemented on the backend.

## Surgical Backend Fixes Applied (`backend/`)
- `backend/Program.cs`: Registered `builder.Services.AddScoped<IExchangeService, ExchangeService>();`.
- `backend/DTOs/SkillDTO.cs`: Restored `User = skill.User.Email` (`string`) for Marketplace compatibility and added `UserId = skill.User.Id` (`int`) + `Username = skill.User.Username` (`string`).
- `backend/DTOs/ExchangeDTO.cs`: Renamed `OferrorDescription` → `OfferorDescription` in `CreateExchangeRequest` and `CounterExchangeRequest`; enriched `ExchangeResponse` and `ExchangeItemResponse` with titles, IDs, usernames, descriptions, notes, points, deadlines, and timestamps.
- `backend/Models/Exchange.cs` & `backend/Services/ExchangeService.cs` & `backend/Services/IExchangeService.cs`: Added `BuildHydratedItems()` to populate `Offeror`, `Offeree`, `Skill`, `ProviderId`, `Provider`, and points on create/counter; enforced `Status.Offered` check and forwarded `Title` in `CounterExchange`; set `OffereeAcceptance = true` in `AcceptExchange`; switched `.First(...)` to `.FirstOrDefault(...) ?? throw new InvalidOperationException(...)`; left `CompleteExchange` (`NotImplementedException`) untouched.
- `backend/Controllers/ExchangeController.cs`: Updated `request.OferrorDescription` → `request.OfferorDescription` and added `InvalidOperationException` / `ArgumentException` `400 BadRequest` handlers on `Counter`, `Accept`, `Reject`, and `Cancel`.
